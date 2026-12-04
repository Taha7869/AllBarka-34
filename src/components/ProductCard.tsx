import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Minus, X, Heart, Scale, Eye, ArrowUpRight, Check } from 'lucide-react';
import type { Product } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useCart } from '../contexts/CartContext';
import { useProductMediaCover } from '../contexts/ProductMediaContext';
import { useSavedProducts } from '../hooks/useSavedProducts';
import { useCatalogActivity } from '../hooks/useCatalogActivity';
import { getLocalized } from '../utils/localize';
import { initialCardPortion, readBundleFormat } from '../lib/merchandisingPresentation';
import BundleContentsSummary from './BundleContentsSummary';
import { sortAndDedupePortions } from '../lib/productSelection';
import { isPackagingProduct, getPackagingMoqDisplay } from '../lib/packagingMoq';
import { openCustomQuoteModal } from '../lib/customQuoteEvent';
import { acquireScrollLock } from '../utils/scrollLock';
import {
  navigateToProductWithTransition,
  shouldInterceptLinkClick,
  supportsViewTransitions,
} from '../lib/viewTransitions';
import ProductImageGallery from './ProductImageGallery';
import CartAddButton from './CartAddButton';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface FormattedUnitRate {
  primary: string;
  secondary?: string;
  text: string;
}

/**
 * Display-only unit rate formatter.
 * Strictly parses explicit weight/volume labels (mg, g, kg, ml, L).
 * Returns null for ambiguous labels ("1 box", "pack of 6", "Bundle", "Combo (...)", etc.).
 * Saffron and specialty mg/small-g packs always display per g (never per mg).
 */
export function formatCategoryUnitRate(
  product: Pick<Product, 'id' | 'category' | 'name_en'>,
  price: number,
  portionLabel: string,
  t: (key: string, fallback?: string) => string,
): FormattedUnitRate | null {
  if (!Number.isFinite(price) || price <= 0 || !portionLabel) return null;
  const match = portionLabel.trim().match(/^(\d+(?:\.\d+)?)\s*(mg|g|kg|ml|l)$/i);
  if (!match) return null;

  const qty = Number(match[1]);
  const rawUnit = match[2].toLowerCase();
  if (!Number.isFinite(qty) || qty <= 0) return null;

  // Oils / liquids (ml or L) -> per 100ml (and per L when >= 100ml)
  if (rawUnit === 'ml' || rawUnit === 'l') {
    const totalMl = rawUnit === 'l' ? qty * 1000 : qty;
    if (totalMl <= 0) return null;
    const per100ml = Math.round((price / totalMl) * 100);
    const perL = Math.round((price / totalMl) * 1000);
    const primary = `Rs. ${per100ml.toLocaleString()} ${t('shop.unitPer100ml', 'per 100ml')}`;
    const secondary = totalMl >= 100 ? `Rs. ${perL.toLocaleString()} ${t('shop.unitPerL', 'per L')}` : undefined;
    return {
      primary,
      secondary,
      text: secondary ? `${primary} · ${secondary}` : primary,
    };
  }

  // Saffron or mg-labelled specialty -> strictly per g (never per mg)
  const isSaffron = /saffron|zafran|زعفران/i.test(`${product.id} ${product.name_en || ''}`);
  if (rawUnit === 'mg' || isSaffron) {
    const totalGrams = rawUnit === 'mg' ? qty / 1000 : rawUnit === 'kg' ? qty * 1000 : qty;
    if (totalGrams <= 0) return null;
    const perG = Math.round(price / totalGrams);
    const primary = `Rs. ${perG.toLocaleString()} ${t('shop.unitPerG', 'per g')}`;
    return { primary, text: primary };
  }

  // Dry fruits, dates, seeds, herbs & spices, pantry essentials (g / kg) -> per 100g & per kg
  const totalGrams = rawUnit === 'kg' ? qty * 1000 : qty;
  if (totalGrams <= 0) return null;
  const per100g = Math.round((price / totalGrams) * 100);
  const perKg = Math.round((price / totalGrams) * 1000);
  const primary = `Rs. ${per100g.toLocaleString()} ${t('shop.unitPer100g', 'per 100g')}`;
  const secondary = `Rs. ${perKg.toLocaleString()} ${t('shop.unitPerKg', 'per kg')}`;
  return {
    primary,
    secondary,
    text: `${primary} · ${secondary}`,
  };
}

export interface QuickAddPickerProps {
  product: Product;
  weights: string[];
  initialWeight: string;
  isWholesale: boolean;
  isOpen: boolean;
  anchorEl: HTMLElement | null;
  onClose: () => void;
  onAddToCart?: (productId: string, weight: string, quantity?: number) => void;
  onQuickView?: (product: Product) => void;
  showCompare?: boolean;
  onCompareFeedback?: (message: string) => void;
  /** Render inline without portal (used for SSR/test inspection when document is absent). */
  renderInline?: boolean;
}

export function QuickAddPicker({
  product,
  weights,
  initialWeight,
  isWholesale,
  isOpen,
  anchorEl,
  onClose,
  onAddToCart,
  onQuickView,
  showCompare = false,
  onCompareFeedback,
  renderInline = false,
}: QuickAddPickerProps) {
  const { t, language, isRtl } = useLanguage();
  const { addToCart } = useCart();
  const mediaCover = useProductMediaCover();
  const { savedIds, setSaved } = useSavedProducts();
  const { compareIds, toggleCompare } = useCatalogActivity();
  const [selectedWeight, setSelectedWeight] = useState(initialWeight || weights[0] || '');
  const [quantity, setQuantity] = useState(1);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : true,
  );
  const [popoverCoords, setPopoverCoords] = useState<{ top: number; left: number }>({ top: 96, left: 16 });
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = useId();

  const firstWeight = weights[0] || '';
  const activeWeight = weights.includes(selectedWeight) ? selectedWeight : firstWeight;
  const activePrice = isWholesale
    ? product.wholesale || product.prices[activeWeight] || 0
    : product.prices[activeWeight] || 0;
  const unitRate = formatCategoryUnitRate(product, activePrice, activeWeight, t);
  const saved = savedIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const isPackaging = isPackagingProduct(product);
  const { moqPieces, minUnits: resolvedMinUnits } = getPackagingMoqDisplay(product, activeWeight || undefined);
  const minUnits = resolvedMinUnits ?? 1;

  useEffect(() => {
    if (!isOpen) return;
    setSelectedWeight(initialWeight || firstWeight);
    setQuantity(minUnits);
  }, [isOpen, product.id, initialWeight, firstWeight, minUnits]);

  useEffect(() => {
    if (!isOpen || renderInline || typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const syncViewport = () => setIsMobile(mq.matches);
    syncViewport();
    mq.addEventListener('change', syncViewport);
    return () => mq.removeEventListener('change', syncViewport);
  }, [isOpen, renderInline]);

  // Anchor desktop popover cleanly inside the viewport bounds
  useIsomorphicLayoutEffect(() => {
    if (!isOpen || isMobile || renderInline || typeof window === 'undefined') return;
    const positionPopover = () => {
      const margin = 12;
      const popoverW = Math.min(376, window.innerWidth - margin * 2);
      const popoverH = dialogRef.current?.offsetHeight || 410;
      const rect = anchorEl?.getBoundingClientRect();
      if (!rect) {
        setPopoverCoords({
          top: Math.max(margin, (window.innerHeight - popoverH) / 2),
          left: Math.max(margin, (window.innerWidth - popoverW) / 2),
        });
        return;
      }
      const preferredLeft = isRtl ? rect.left : rect.right - popoverW;
      const left = Math.max(margin, Math.min(preferredLeft, window.innerWidth - popoverW - margin));
      const spaceBelow = window.innerHeight - rect.bottom - margin;
      const preferredTop = spaceBelow >= Math.min(popoverH, 320) ? rect.bottom + 8 : rect.top - popoverH - 8;
      const top = Math.max(margin, Math.min(preferredTop, window.innerHeight - popoverH - margin));
      setPopoverCoords({ top: Math.round(top), left: Math.round(left) });
    };
    positionPopover();
    window.addEventListener('resize', positionPopover);
    window.addEventListener('scroll', positionPopover, { passive: true });
    return () => {
      window.removeEventListener('resize', positionPopover);
      window.removeEventListener('scroll', positionPopover);
    };
  }, [isOpen, isMobile, anchorEl, isRtl, renderInline, activeWeight]);

  // Accessibility: focus management, Escape, outside click, and mobile scroll lock / inert
  useEffect(() => {
    if (!isOpen || renderInline || typeof window === 'undefined') return;
    const previousFocus = anchorEl || (document.activeElement as HTMLElement | null);
    const root = document.getElementById('root');
    const previousInert = root?.inert ?? false;
    let releaseLock: (() => void) | null = null;

    if (isMobile) {
      if (root) root.inert = true;
      releaseLock = acquireScrollLock();
    }

    const frame = requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (dialog && !dialog.contains(document.activeElement)) {
        const firstChip = dialog.querySelector<HTMLElement>('[data-shop-size-chip][aria-pressed="true"], [data-shop-size-chip]');
        (firstChip || closeBtnRef.current)?.focus({ preventScroll: true });
      }
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const controls = Array.from(
        dialog.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]'),
      ).filter(el => el.getClientRects().length > 0);
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    const handlePointerDown = (event: MouseEvent | PointerEvent) => {
      if (isMobile) return;
      const target = event.target as Node | null;
      if (!target) return;
      if (dialogRef.current?.contains(target)) return;
      if (anchorEl?.contains(target)) return;
      onCloseRef.current();
    };

    document.addEventListener('keydown', handleKeyDown, true);
    if (!isMobile) document.addEventListener('pointerdown', handlePointerDown, true);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', handleKeyDown, true);
      if (!isMobile) document.removeEventListener('pointerdown', handlePointerDown, true);
      if (releaseLock) releaseLock();
      if (isMobile && root) root.inert = previousInert;
      if (previousFocus && previousFocus.isConnected && !previousFocus.closest('[inert]')) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [isOpen, isMobile, anchorEl, renderInline]);

  if (!isOpen) return null;

  const productName = getLocalized(product, 'name', language);
  const productOrigin = getLocalized(product, 'origin', language);
  const titleFont = language === 'ur' ? 'font-urdu text-[19px]' : language === 'ar' ? 'font-arabic text-[21px]' : 'font-serif text-[21px]';

  const handleAdd = () => {
    if (!activeWeight || !activePrice) return;
    if (onAddToCart) onAddToCart(product.id, activeWeight, quantity);
    else addToCart(product, activeWeight, quantity);
    onClose();
  };

  const innerContent = (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="flex flex-col gap-3.5">
      <div className="shop-quickadd-header">
        <img src={mediaCover(product)} alt="" className="shop-quickadd-thumb" width={56} height={56} loading="eager" />
        <div className="shop-quickadd-head-meta">
          {productOrigin && (
            <p data-shop-origin="" className="shop-quickadd-origin" dir="auto">
              {productOrigin}
            </p>
          )}
          <h3 id={titleId} lang={language} className={`shop-quickadd-name ${titleFont}`} dir="auto">
            <Link to={`/product/${product.id}`} onClick={onClose} className="focus-ring rounded-sm hover:text-[var(--color-accent-text)]">
              {productName}
            </Link>
          </h3>
        </div>
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label={t('shop.closeQuickAdd', 'Close size options')}
          className="shop-quickadd-close focus-ring"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      {weights.length > 0 && (
        <fieldset className="border-0 p-0 m-0">
          <legend className="mb-2 text-xs font-semibold text-[var(--color-text-secondary)]" dir="auto">
            {t('shop.chooseSize', 'Select size')}
          </legend>
          <div className="shop-quickadd-chips" role="group" aria-label={t('shop.portion')}>
            {weights.map(size => {
              const sizePrice = isWholesale ? product.wholesale || product.prices[size] : product.prices[size];
              const isSelected = activeWeight === size;
              return (
                <button
                  key={size}
                  type="button"
                  data-shop-size-chip={size}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedWeight(size)}
                  className="shop-size-chip focus-ring"
                >
                  <span dir="ltr">{size}</span>
                  <span className="shop-size-chip-price" dir="ltr">
                    {`Rs. ${sizePrice.toLocaleString()}`}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {activePrice > 0 && (
        <div className="shop-unit-rate-box">
          <span className="shop-unit-rate-price">
            <bdi dir="ltr">{`Rs. ${activePrice.toLocaleString()}`}</bdi>
          </span>
          {unitRate && (
            <span data-shop-unit-rate="" className="shop-unit-rate-text" dir="auto">
              <bdi>{unitRate.text}</bdi>
            </span>
          )}
          {isPackaging && moqPieces !== null && (
            <span className="text-[11px] font-semibold text-[var(--color-accent-text)]">
              MOQ: {moqPieces} pcs
            </span>
          )}
        </div>
      )}

      {/* Reserved empty slot for Oils packaging option (filled by Claude in Phase 2 — Floor 1/3) */}
      {product.category === 'oils' && <div data-packaging-slot="oils" />}

      <div className="shop-quickadd-cta-row">
        <div className="shop-qty-stepper" dir="ltr">
          <button
            type="button"
            aria-label={t('cart.decrease')}
            disabled={quantity <= minUnits}
            onClick={() => setQuantity(q => Math.max(minUnits, q - 1))}
            className="shop-qty-btn focus-ring"
          >
            <Minus size={15} aria-hidden="true" />
          </button>
          <output aria-label={t('quantity')} className="min-w-7 text-center text-sm font-semibold">
            {quantity}
          </output>
          <button
            type="button"
            aria-label={t('cart.increase')}
            disabled={quantity >= 50}
            onClick={() => setQuantity(q => Math.min(50, q + 1))}
            className="shop-qty-btn focus-ring"
          >
            <Plus size={15} aria-hidden="true" />
          </button>
        </div>

        <CartAddButton
          productId={product.id}
          portion={activeWeight}
          disabled={!activeWeight || !activePrice}
          onAdd={handleAdd}
          className="shop-quickadd-submit focus-ring"
        >
          <span className="inline-flex flex-wrap items-center justify-center gap-x-1.5">
            <span>{t('addToCart')}</span>
            <span aria-hidden="true">·</span>
            <bdi dir="ltr" className="whitespace-nowrap">
              Rs. {(activePrice * quantity).toLocaleString()}
            </bdi>
          </span>
        </CartAddButton>
      </div>

      <div className="shop-quickadd-utils">
        <button
          type="button"
          aria-pressed={saved}
          onClick={() => setSaved(product.id, !saved)}
          className="shop-util-btn focus-ring"
        >
          <Heart size={15} strokeWidth={1.7} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
          <span dir="auto">{saved ? t('shop.saved') : t('shop.save')}</span>
        </button>

        {showCompare && (
          <button
            type="button"
            aria-pressed={isCompared}
            onClick={() => {
              const added = toggleCompare(product.id);
              onCompareFeedback?.(added ? t('shop.compareUpdated') : t('shop.compareFull'));
            }}
            className="shop-util-btn focus-ring"
          >
            <Scale size={15} aria-hidden="true" />
            <span dir="auto">
              {t(isCompared ? 'shop.compared' : 'shop.compareAdd')} ({compareIds.length}/3)
            </span>
          </button>
        )}

        {onQuickView && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onQuickView(product);
            }}
            className="shop-util-btn focus-ring"
          >
            <Eye size={15} aria-hidden="true" />
            <span dir="auto">{t('quickView')}</span>
          </button>
        )}

        <Link to={`/product/${product.id}`} onClick={onClose} className="shop-util-btn focus-ring ms-auto">
          <span dir="auto">{t('dest.common.viewDetails', 'View details')}</span>
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );

  if (renderInline || typeof document === 'undefined') {
    return (
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-shop-quickadd="sheet"
        className="shop-quickadd-sheet"
      >
        <div className="shop-sheet-handle" aria-hidden="true" />
        <div className="shop-quickadd-scroll">{innerContent}</div>
      </div>
    );
  }

  if (isMobile) {
    return createPortal(
      <div
        className="shop-quickadd-backdrop"
        dir="ltr"
        onClick={event => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          data-shop-quickadd="sheet"
          className="shop-quickadd-sheet"
        >
          <div className="shop-sheet-handle" aria-hidden="true" />
          <div className="shop-quickadd-scroll">{innerContent}</div>
        </div>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div className="shop-quickadd-popover-layer" dir="ltr">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby={titleId}
        data-shop-quickadd="popover"
        style={{ top: `${popoverCoords.top}px`, left: `${popoverCoords.left}px` }}
        className="shop-quickadd-popover"
      >
        {innerContent}
      </div>
    </div>,
    document.body,
  );
}

export interface ProductCardProps {
  product: Product;
  isWholesale: boolean;
  onAddToCart?: (productId: string, weight: string, quantity?: number) => void;
  onQuickView?: (product: Product) => void;
  viewMode?: 'grid' | 'list';
  /** Homepage showcase: retains dedicated desktop action compatibility. */
  separateActions?: boolean;
  /** 'shop' renders the strict minimal card across all breakpoints; 'editorial' adds desktop Add to Bag for Home/Journal/Gifting. */
  surface?: 'shop' | 'editorial';
  showCompare?: boolean;
  onCompareFeedback?: (message: string) => void;
  cardClassName?: string;
}

export default function ProductCard({
  product,
  isWholesale,
  onAddToCart,
  onQuickView,
  viewMode = 'grid',
  separateActions = false,
  surface = 'editorial',
  showCompare = false,
  onCompareFeedback,
  cardClassName = '',
}: ProductCardProps) {
  const { t, language } = useLanguage();
  const { addToCart } = useCart();
  const { savedIds, setSaved } = useSavedProducts();
  const saved = savedIds.includes(product.id);
  const navigate = useNavigate();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerAnchor, setPickerAnchor] = useState<HTMLElement | null>(null);
  const [justAddedDirect, setJustAddedDirect] = useState(false);
  const directTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (directTimerRef.current) clearTimeout(directTimerRef.current);
  }, []);

  const disabledLabels = new Set(
    Array.isArray(product.variants)
      ? product.variants.filter(v => v && v.available === false).map(v => v.label)
      : [],
  );
  const weights = sortAndDedupePortions(
    Object.keys(product.prices || {}).filter(
      weight => !disabledLabels.has(weight) && Number.isFinite(product.prices[weight]) && product.prices[weight] > 0,
    ),
  );
  const defaultWeight = initialCardPortion(product, weights);

  const hasAvailablePrice = weights.length > 0;
  const isQuoteOnly = Boolean(product.quoteOnly || product.orderMode === 'inquiry_quote');
  const isOutOfStock = !isQuoteOnly && !hasAvailablePrice;

  // "From Rs. X" strictly from live available variant prices (minimum among available positive prices)
  const availablePrices = weights.map(w => product.prices[w]).filter(p => Number.isFinite(p) && p > 0);
  const lowestAvailablePrice = availablePrices.length > 0 ? Math.min(...availablePrices) : 0;
  const displayPrice = isWholesale
    ? product.wholesale && product.wholesale > 0
      ? product.wholesale
      : lowestAvailablePrice
    : lowestAvailablePrice;

  const { moqPieces, minUnits: resolvedMinUnits } = getPackagingMoqDisplay(product, defaultWeight || undefined);
  const minUnits = resolvedMinUnits ?? 1;

  const productName = getLocalized(product, 'name', language);
  const scriptFontClass =
    language === 'ur' ? 'font-urdu' : language === 'ar' ? 'font-arabic' : 'font-serif';

  const handleDirectAdd = (weightToAdd: string) => {
    if (!weightToAdd) return;
    if (onAddToCart) onAddToCart(product.id, weightToAdd, minUnits);
    else addToCart(product, weightToAdd, minUnits);
    setJustAddedDirect(true);
    if (directTimerRef.current) clearTimeout(directTimerRef.current);
    directTimerRef.current = setTimeout(() => setJustAddedDirect(false), 1200);
  };

  const handlePlusClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (isOutOfStock) return;
    if (isQuoteOnly) {
      openCustomQuoteModal({
        productId: product.id,
        variantLabel: defaultWeight,
        mode: defaultWeight?.startsWith('Empty') ? 'empty' : 'filled',
        quantity: moqPieces ?? 50,
      });
      return;
    }
    if (weights.length === 1) {
      handleDirectAdd(weights[0]);
      return;
    }
    setPickerAnchor(event.currentTarget);
    setPickerOpen(prev => !prev);
  };

  const handleNavigateTitle = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!shouldInterceptLinkClick(event) || !supportsViewTransitions()) return;
    const card = event.currentTarget.closest('article');
    const img = card?.querySelector<HTMLElement>('.product-gallery img') || null;
    if (!img) return;
    event.preventDefault();
    navigateToProductWithTransition(navigate, `/product/${product.id}`, {
      productId: product.id,
      sourceElement: img,
    });
  };

  const cardClasses = [
    'boutique-product-card',
    'shop-card',
    'shop-card-surface',
    surface === 'shop' ? 'table-catalog-card' : '',
    viewMode === 'list' ? 'shop-card-list catalog-list-card' : '',
    cardClassName,
  ]
    .filter(Boolean)
    .join(' ');

  const isEditorialDesktop = surface === 'editorial';

  return (
    <article
      data-product-id={product.id}
      dir={language === 'en' ? 'ltr' : 'rtl'}
      className={cardClasses}
    >
      {/* Branded Photo Plate (contains its own PDP Link) */}
      <div className="shop-card-media">
        <ProductImageGallery product={product} />
      </div>

      {/* Body: Title Link + Bottom Price & Quick-Add Row (never nested inside links) */}
      <div className="shop-card-body">
        <Link
          to={`/product/${product.id}`}
          lang={language}
          dir="auto"
          onClick={handleNavigateTitle}
          className={`shop-card-title-link focus-ring whitespace-normal break-words ${scriptFontClass}`}
        >
          <h3
            lang={language}
            className={`shop-card-title whitespace-normal break-words [overflow-wrap:anywhere] ${scriptFontClass}`}
          >
            {productName}
          </h3>
        </Link>

        {product.isBundle && (
          <div className="shop-bundle-desktop-summary">
            {!readBundleFormat(product) && getLocalized(product, 'contents', language) && (
              <p className="text-xs leading-5 text-[var(--color-text-secondary)]" dir="auto">
                {getLocalized(product, 'contents', language)}
              </p>
            )}
            <BundleContentsSummary product={product} />
          </div>
        )}

        {isEditorialDesktop && !separateActions && (
          <div className="shop-editorial-desktop-bar">
            <div className="flex items-center gap-2 min-w-0">
              <Link
                to={`/product/${product.id}`}
                className="focus-ring inline-flex w-fit items-center gap-1 text-[11px] font-medium text-[var(--color-accent-text)] hover:underline"
              >
                <span>{t('dest.common.viewDetails', 'View Details')}</span>
              </Link>
              {defaultWeight && !isQuoteOnly && (
                <span className="text-[11px] text-[var(--color-text-secondary)]" dir="ltr">
                  · {defaultWeight}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {onQuickView && (
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onQuickView(product);
                  }}
                  aria-label={`${t('quickView')}: ${productName}`}
                  className="focus-ring inline-flex min-h-11 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-accent-text)]"
                >
                  <Eye size={14} strokeWidth={1.7} aria-hidden="true" />
                  <span dir="auto">{t('quickView')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  setSaved(product.id, !saved);
                }}
                aria-pressed={saved}
                aria-label={`${saved ? t('shop.unsave') : t('shop.save')}: ${productName}`}
                className="focus-ring flex h-11 w-11 items-center justify-center rounded-full text-[var(--color-accent-text)] hover:bg-[var(--color-accent)]/10"
              >
                <Heart size={16} strokeWidth={1.7} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Bottom row: "From Rs. X" + 1-tap "+" */}
        <div className="shop-card-footer">
          <div className="shop-card-price-block">
            {isQuoteOnly ? (
              <span className="shop-card-price">{t('catalog.requestQuote')}</span>
            ) : isOutOfStock ? (
              <span className="shop-card-oos">{t('outOfStock')}</span>
            ) : (
              <span className="shop-card-price">
                {weights.length > 1 && !isWholesale && (
                  <span className="shop-card-from" dir="auto">
                    {t('shop.fromPrefix', 'From')}
                  </span>
                )}
                <bdi dir="ltr">{`Rs. ${displayPrice.toLocaleString()}`}</bdi>
              </span>
            )}
          </div>

          {/* Shop cards (all breakpoints) & Editorial cards (mobile <640px): clean 1-tap "+" */}
          {!isOutOfStock && (
            <div className={isEditorialDesktop ? 'sm:hidden' : 'flex items-center gap-1.5'}>
              {!isEditorialDesktop && onQuickView && (
                <button
                  type="button"
                  aria-label={t('shop.quick')}
                  onClick={e => {
                    e.stopPropagation();
                    onQuickView(product);
                  }}
                  className="hidden sm:inline-flex shop-card-quickview-btn focus-ring"
                >
                  <Eye size={17} strokeWidth={1.7} aria-hidden="true" />
                </button>
              )}
              {isQuoteOnly ? (
                <button
                  type="button"
                  onClick={handlePlusClick}
                  aria-label={`${t('catalog.requestQuote')}: ${productName}`}
                  className="shop-card-quote-btn focus-ring"
                >
                  <ArrowUpRight size={16} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  data-shop-quick-add={weights.length === 1 ? 'direct' : 'picker'}
                  aria-haspopup={weights.length >= 2 ? 'dialog' : undefined}
                  aria-expanded={weights.length >= 2 ? pickerOpen : undefined}
                  aria-label={`${t('shop.quickAdd', 'Quick add')}: ${productName}`}
                  onClick={handlePlusClick}
                  className="shop-card-plus-btn focus-ring"
                >
                  {justAddedDirect ? (
                    <Check size={18} strokeWidth={2.2} aria-hidden="true" />
                  ) : (
                    <Plus size={19} strokeWidth={2} aria-hidden="true" />
                  )}
                </button>
              )}
            </div>
          )}

          {/* Editorial desktop (>=640px) quick-options + direct Add to Bag */}
          {isEditorialDesktop && !isOutOfStock && (
            <div className="hidden sm:flex items-center gap-1.5">
              {isQuoteOnly ? (
                <button
                  type="button"
                  onClick={handlePlusClick}
                  className="shop-card-quote-btn focus-ring"
                >
                  <span>{t('catalog.requestQuote')}</span>
                </button>
              ) : (
                <>
                  {weights.length >= 2 && (
                    <button
                      type="button"
                      data-shop-quick-add="picker"
                      aria-haspopup="dialog"
                      aria-expanded={pickerOpen}
                      aria-label={`${t('shop.chooseSize', 'Select size')}: ${productName}`}
                      onClick={e => {
                        e.stopPropagation();
                        setPickerAnchor(e.currentTarget);
                        setPickerOpen(prev => !prev);
                      }}
                      className="shop-card-plus-btn focus-ring"
                    >
                      <Plus size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                  )}
                  <CartAddButton
                    productId={product.id}
                    portion={defaultWeight}
                    onAdd={() => handleDirectAdd(defaultWeight)}
                    className="shop-card-editorial-add focus-ring"
                  >
                    <span>{t('addToCart')}</span>
                  </CartAddButton>
                </>
              )}
            </div>
          )}
        </div>

        {separateActions && onQuickView && (
          <div className="hidden sm:flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={event => {
                event.stopPropagation();
                onQuickView(product);
              }}
              className="shop-util-btn focus-ring flex-1"
              aria-label={`${t('quickView')} - ${productName}`}
            >
              <Eye size={15} strokeWidth={1.6} aria-hidden="true" />
              <span dir="auto">{t('quickView')}</span>
            </button>
            <Link
              to={`/product/${product.id}`}
              className="shop-util-btn focus-ring flex-1"
              aria-label={`${t('dest.common.viewDetails', 'View details')}: ${productName}`}
            >
              <span dir="auto">{t('dest.common.viewDetails', 'View details')}</span>
              <ArrowUpRight size={14} strokeWidth={1.7} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>

      {/* Quick-Add Sheet (phone) / Anchored Popover (desktop) for multi-size products */}
      {weights.length >= 2 && (
        <QuickAddPicker
          product={product}
          weights={weights}
          initialWeight={defaultWeight}
          isWholesale={isWholesale}
          isOpen={pickerOpen}
          anchorEl={pickerAnchor}
          onClose={() => setPickerOpen(false)}
          onAddToCart={onAddToCart}
          onQuickView={onQuickView}
          showCompare={showCompare || surface === 'shop'}
          onCompareFeedback={onCompareFeedback}
        />
      )}
    </article>
  );
}
