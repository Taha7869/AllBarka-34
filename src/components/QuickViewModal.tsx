import { usePrefersReducedMotion as useReducedMotion } from '../hooks/usePrefersReducedMotion';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { X, ShoppingBag, Minus, Plus, ArrowUpRight } from 'lucide-react';
import type { Product } from '../types';
import ProductDetailAccordion from './ProductDetailAccordion';
import ProductImageGallery from './ProductImageGallery';
import PulseHeart from './PulseHeart';
import { formatCategoryUnitRate } from './ProductCard';
import { useCart } from '../contexts/CartContext';
import { useSavedProducts } from '../hooks/useSavedProducts';
import { acquireScrollLock } from '../utils/scrollLock';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalized } from '../utils/localize';
import { useProductMedia } from '../contexts/ProductMediaContext';
import ProductVideo from './ProductVideo';
import { openCustomQuoteModal } from '../lib/customQuoteEvent';
import IndicativePriceNotice from './IndicativePriceNotice';
import { buildProductDetailsPath } from '../lib/productDetailHandoff';
import { sortAndDedupePortions } from '../lib/productSelection';

interface QuickViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  onAddToCart?: (productId: string, weight: string, quantity?: number) => void;
}

export default function QuickViewModal({ isOpen, onClose, product, onAddToCart }: QuickViewModalProps) {
  const { addToCart } = useCart();
  const { t, language, isRtl } = useLanguage();
  const { savedIds, setSaved } = useSavedProducts();
  const reduceMotion = useReducedMotion();
  const [selectedWeight, setSelectedWeight] = useState('');
  const [quantity, setQuantity] = useState(1);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const productId = product?.id;
  const productMedia = useProductMedia(product);

  useEffect(() => {
    if (!isOpen || !productId) return;
    setSelectedWeight('');
    setQuantity(1);
    const previousFocus = document.activeElement as HTMLElement | null;
    const releaseLock = acquireScrollLock();
    const frame = requestAnimationFrame(() => dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus());
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
      }
      if (event.key !== 'Tab') return;
      const controls = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]') || [],
      );
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', handleKey);
      releaseLock();
      previousFocus?.focus();
    };
  }, [isOpen, productId]);

  if (!isOpen || !product || product.active === false) return null;
  const disabledLabels = new Set(
    product.variants?.filter(variant => variant.available === false).map(variant => variant.label) || [],
  );
  const weights = sortAndDedupePortions(
    Object.keys(product.prices || {}).filter(
      label => !disabledLabels.has(label) && Number.isFinite(product.prices[label]) && product.prices[label] > 0,
    ),
  );
  const weight = weights.includes(selectedWeight) ? selectedWeight : weights[0];
  const price = (weight ? product.prices[weight] : 0) || 0;
  const unitRate = weight ? formatCategoryUnitRate(product, price, weight, t) : null;
  const supportsBargain = product.isBidBox || product.category === 'gift-boxes' || product.category === 'bundles' || product.isBundle;

  const add = () => {
    if (product.quoteOnly || !weight || !price) return;
    if (onAddToCart) onAddToCart(product.id, weight, quantity);
    else addToCart(product, weight, quantity);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-6" dir="ltr">
      <motion.div
        aria-hidden="true"
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.2 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quickview-product-name"
        id="quickview-modal-container"
        initial={reduceMotion ? false : { opacity: 0, y: 15, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.2 }}
        className="shop-quickview-modal relative z-10 grid max-h-[90svh] w-full max-w-4xl overflow-y-auto rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink)] shadow-2xl md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      >
        <button
          type="button"
          id="quickview-close-btn"
          onClick={onClose}
          aria-label={t('close')}
          className="focus-ring absolute right-3 top-3 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <div className="relative min-w-0 border-b border-[var(--color-border)] bg-[var(--color-base)] p-4 pt-16 md:border-b-0 md:border-r md:p-5 md:pt-8">
          <div className="mx-auto w-full max-w-[260px] md:sticky md:top-8 md:max-w-none">
            <ProductImageGallery key={product.id} product={product} linkToDetails={false} sizes="(max-width: 768px) 92vw, 520px" />
            <p
              data-shop-origin=""
              className="mt-4 text-center text-xs font-medium text-[var(--color-accent-text)]"
              dir="auto"
            >
              {getLocalized(product, 'origin', language)}
            </p>
            <ProductVideo
              videoUrl={productMedia.videoUrl}
              poster={productMedia.videoPoster || productMedia.images[0]}
              productName={getLocalized(product, 'name', language)}
              className="mt-4"
            />
          </div>
        </div>

        <div className="min-w-0 p-5 sm:p-7 md:pt-14" dir={isRtl ? 'rtl' : 'ltr'}>
          <h2
            id="quickview-product-name"
            lang={language}
            className={`max-w-full whitespace-normal break-words [overflow-wrap:anywhere] font-normal ${
              language === 'ur' ? 'font-urdu text-[26px]' : language === 'ar' ? 'font-arabic text-3xl' : 'font-serif text-3xl leading-tight'
            }`}
            dir="auto"
          >
            {getLocalized(product, 'name', language)}
          </h2>

          <p className="mt-3 text-sm leading-7 text-[var(--color-text-secondary)]" dir="auto">
            {getLocalized(product, 'desc', language)}
          </p>

          {getLocalized(product, 'tasteProfile', language) && (
            <div className="mt-4 rounded-xl border border-[var(--color-border)] p-3 text-xs leading-6">
              <strong className="block text-[var(--color-accent-text)]">{t('tasteProfile')}</strong>
              <span dir="auto">{getLocalized(product, 'tasteProfile', language)}</span>
            </div>
          )}

          {getLocalized(product, 'contents', language) && (
            <div className="mt-3 rounded-xl border border-[var(--color-border)] p-3 text-xs leading-6">
              <strong className="block text-[var(--color-accent-text)]">{t('packContents')}</strong>
              <span dir="auto">{getLocalized(product, 'contents', language)}</span>
            </div>
          )}

          {(product.isBidBox || product.priceIndicative) && <IndicativePriceNotice className="mt-3" />}

          {product.isBidBox && product.bidBoxConfig && (
            <div className="mt-3 space-y-2 rounded-xl border border-[#C7982F]/35 bg-[#FAF6EE] dark:bg-[#222825] p-3 text-xs leading-5 text-[#29231D] dark:text-[#EFEAE2]">
              {product.bidBoxConfig.dimensionsAndCapacity && (
                <div>
                  <strong className="block text-[11px] font-semibold text-[#8C6B1B] dark:text-[#E4C783]">
                    Box dimensions &amp; capacity
                  </strong>
                  <span>{product.bidBoxConfig.dimensionsAndCapacity}</span>
                </div>
              )}
              {product.bidBoxConfig.emptyOptionDetails && (
                <div className="border-t border-[#C7982F]/20 pt-1.5">
                  <strong className="block text-[11px] font-semibold text-[#8C6B1B] dark:text-[#E4C783]">
                    Empty box option (bulk tiers)
                  </strong>
                  <span>{product.bidBoxConfig.emptyOptionDetails}</span>
                </div>
              )}
              {product.bidBoxConfig.filledOptionDetails && (
                <div className="border-t border-[#C7982F]/20 pt-1.5">
                  <strong className="block text-[11px] font-semibold text-[#8C6B1B] dark:text-[#E4C783]">
                    Filled with AllBarka dry fruits
                  </strong>
                  <span>{product.bidBoxConfig.filledOptionDetails}</span>
                </div>
              )}
            </div>
          )}

          {product.quoteOnly ? (
            <>
              <p className="mt-5 text-sm leading-7 text-[var(--color-text-secondary)]">{t('catalog.quoteDescription')}</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openCustomQuoteModal({
                    productId: product.id,
                    variantLabel: weight,
                    mode: weight?.startsWith('Empty') ? 'empty' : 'filled',
                    quantity: quantity > 0 ? quantity : 50,
                  });
                }}
                className="focus-ring mt-4 flex min-h-12 w-full items-center justify-center rounded-full bg-[#042821] px-4 text-sm font-semibold text-[#FDFBF7]"
              >
                {t('catalog.requestQuote')}
              </button>
            </>
          ) : (
            <>
              <div className="mt-5 flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <p className="font-serif text-3xl text-[var(--color-text-price)]">
                    <bdi dir="ltr">{price > 0 ? `Rs. ${price.toLocaleString()}` : t('outOfStock')}</bdi>
                  </p>
                  {unitRate && (
                    <p data-shop-unit-rate="" className="mt-0.5 text-xs text-[var(--color-text-secondary)]" dir="auto">
                      <bdi>{unitRate.text}</bdi>
                    </p>
                  )}
                </div>
                {weights.length > 0 && (
                  <span className="rounded-full bg-[#0e7a53]/10 px-3 py-1.5 text-xs text-[#0e7a53] dark:text-[#8cd7b1]">
                    {t('inStock')}
                  </span>
                )}
              </div>

              {weights.length > 0 && (
                <fieldset className="mt-5 border-0 p-0">
                  <legend className="mb-3 text-xs font-semibold">{t('selectWeight')}</legend>
                  <div className="flex flex-wrap gap-2" dir="ltr">
                    {weights.map(size => (
                      <button
                        type="button"
                        key={size}
                        aria-pressed={weight === size}
                        onClick={() => setSelectedWeight(size)}
                        className={`focus-ring min-h-[44px] min-w-[44px] rounded-xl border px-4 text-xs font-semibold transition-colors ${
                          weight === size
                            ? 'border-[#042821] bg-[#042821] text-[#FDFBF7] dark:border-[#D4A843] dark:bg-[#0E4A3B]'
                            : 'border-[var(--color-border)] bg-[var(--color-base)] hover:border-[#c7982f]'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {/* Reserved empty slot for Oils packaging option (filled by Claude in Phase 2 — Floor 1/3) */}
              {product.category === 'oils' && <div data-packaging-slot="oils" />}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-h-12 items-center rounded-full border border-[var(--color-border)]" dir="ltr">
                  <button
                    type="button"
                    aria-label={t('cart.decrease')}
                    disabled={quantity <= 1}
                    onClick={() => setQuantity(q => Math.max(1, q - 1))}
                    className="focus-ring flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-30"
                  >
                    <Minus size={16} aria-hidden="true" />
                  </button>
                  <output aria-label={t('quantity')} className="min-w-8 text-center text-sm">
                    {quantity}
                  </output>
                  <button
                    type="button"
                    aria-label={t('cart.increase')}
                    disabled={quantity >= 50}
                    onClick={() => setQuantity(q => Math.min(50, q + 1))}
                    className="focus-ring flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-30"
                  >
                    <Plus size={16} aria-hidden="true" />
                  </button>
                </div>
                <PulseHeart
                  liked={savedIds.includes(product.id)}
                  onChange={next => setSaved(product.id, next)}
                  label={t('shop.save')}
                  savedLabel={t('shop.unsave')}
                />
              </div>

              {weights.length > 0 && (
                <button
                  type="button"
                  onClick={add}
                  id="quickview-add-to-cart-btn"
                  disabled={!price || !weight}
                  className="focus-ring mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#042821] px-4 text-sm font-semibold text-[#FDFBF7] hover:bg-[#0A3C31] dark:bg-[#0E4A3B] disabled:opacity-40"
                >
                  <ShoppingBag size={17} aria-hidden="true" />
                  <span>{t('addToCart')}</span>
                  <bdi dir="ltr">— Rs. {(price * quantity).toLocaleString()}</bdi>
                </button>
              )}

              {supportsBargain && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openCustomQuoteModal({
                      productId: product.id,
                      variantLabel: weight,
                      mode: weight?.startsWith('Empty') ? 'empty' : 'filled',
                      quantity: quantity > 0 ? quantity : 50,
                    });
                  }}
                  className="focus-ring mt-2.5 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-[#8C6B1B] bg-[#FAF6EE] dark:bg-[#222825] px-4 text-xs font-semibold text-[#8C6B1B] dark:text-[#E4C783] hover:bg-[#8C6B1B] hover:text-white"
                >
                  Request custom quote / Offer your price
                </button>
              )}
            </>
          )}

          <Link
            to={buildProductDetailsPath(product, { variant: weight || '', quantity })}
            onClick={onClose}
            className="focus-ring mt-2 flex min-h-11 items-center justify-center gap-2 rounded-full text-xs font-semibold text-[var(--color-accent-text)]"
          >
            <span>{t('viewFullDetails')}</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>

          <div className="mt-5">
            <ProductDetailAccordion key={product.id} product={product} defaultOpenKey="" />
          </div>
        </div>
      </motion.div>
    </div>
  );
}
