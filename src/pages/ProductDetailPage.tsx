import BundleContentsSummary from '../components/BundleContentsSummary';
import BundleInsideList from '../components/BundleInsideList';
import PdpStickyBuyBar from '../components/PdpStickyBuyBar';
import { readBundleFormat } from '../lib/merchandisingPresentation';
import CartAddButton from '../components/CartAddButton';
import { readProductDetailHandoff } from '../lib/productDetailHandoff';
import { productSeo } from '../lib/productSeo';
import { useCatalogProducts, useCatalogLoading } from '../contexts/CatalogContext';
import { ProductDetailSkeleton } from '../components/StorefrontSkeletons';
import BoxLidReveal from '../components/BoxLidReveal';
import { useCatalogActivity } from '../hooks/useCatalogActivity';
import { unitPrice } from '../lib/catalogActivity';
import { useSavedProducts } from '../hooks/useSavedProducts';
import { shareProductLink } from '../lib/pwa';
import React, { lazy, Suspense, useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { PRODUCTS, getProductImage } from '../data/products';
import { isSingleImageCatalogProduct } from '../data/productImages';
import { useProductMedia, useProductMediaCover } from '../contexts/ProductMediaContext';
import { clampPhotoIndex } from '../lib/productPhotoViewer';
import ProductVideo from '../components/ProductVideo';
import { Product, CartItem } from '../types';
import ProductDetailAccordion from '../components/ProductDetailAccordion';
const VarietyComparisonModal = lazy(() => import('../components/VarietyComparisonModal'));
import SEO from '../components/SEO';
import { ShieldCheck, Sparkles, ArrowLeft, ArrowRight, Truck, Award, AlertCircle, Info, Share2, Maximize2, MessageSquareQuote, Package, Gift, MessageCircle, ChevronDown } from 'lucide-react';
import { useCart, FREE_SHIPPING_THRESHOLD } from '../contexts/CartContext';
import TrustBadges from '../components/TrustBadges';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalized } from '../utils/localize';
import PulseHeart from '../components/PulseHeart';
import { buildHumanSupportWhatsAppUrl } from '../config/contacts';
import CustomWeightInput from '../components/CustomWeightInput';
import { resolveCustomWeight, supportsCustomWeight } from '../lib/productVariants';
import { displayProductPrice, sortAndDedupePortions } from '../lib/productSelection';
import { openCustomQuoteModal } from '../lib/customQuoteEvent';
const ProductPhotoViewer = lazy(() => import('../components/ProductPhotoViewer'));
import { isPackagingProduct, getPackagingMoqDisplay } from '../lib/packagingMoq';
import IndicativePriceNotice from '../components/IndicativePriceNotice';
import { isFilledPackagingVariant } from '../lib/filledGiftPricing';
import { resolveBidBoxConfig } from '../lib/bidBoxPricing';
import { recordFunnelEvent } from '../lib/funnelTelemetry';
import { buildWhatsAppOrderUrl } from '../lib/whatsappOrder';
import RollingNumber from '../components/RollingNumber';
import {
  claimProductTransitionTarget,
  navigateBackFromProductWithTransition,
  navigateToProductWithTransition,
  shouldInterceptLinkClick,
  supportsViewTransitions,
} from '../lib/viewTransitions';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export default function ProductDetailPage() {
  const PRODUCTS = useCatalogProducts();
  const catalogLoading = useCatalogLoading();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { addToCart, subtotal: cartSubtotal } = useCart();
  const purchaseRef = useRef<HTMLDivElement>(null);
  const { t, language } = useLanguage();
  
  const product = PRODUCTS.find((p) => p.id === id && p.active !== false);
  const productMedia = useProductMedia(product);
  const mediaCover = useProductMediaCover();
  const navigationHandoff = useMemo(() => product ? readProductDetailHandoff(product, searchParams) : null, [product, searchParams]);
  const handoffRouteKey = JSON.stringify([id, searchParams.getAll('variant'), searchParams.getAll('quantity')]);
  const appliedHandoff = useRef<string | null>(null);
  const appliedProduct = useRef<Product | null>(null);
  const [selectionReviewRequired, setSelectionReviewRequired] = useState(() => navigationHandoff?.needsReview || false);
  const [selectedWeightLabel, setSelectedWeightLabel] = useState(() => navigationHandoff?.variant || '');
  const [customWeightSelected, setCustomWeightSelected] = useState(false);
  // Retail shows three sizes; bigger and custom sizes sit behind "More sizes" (decision of 1 Dec 2026).
  const [moreSizesOpen, setMoreSizesOpen] = useState(false);
  const [customGrams, setCustomGrams] = useState('100');
  const [quantity, setQuantity] = useState(() => navigationHandoff?.quantity || 1);
  const [imageError, setImageError] = useState(false);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [gallerySwitched, setGallerySwitched] = useState(false);

  const isPackaging = Boolean(product && isPackagingProduct(product));
  const bidBoxConfig = useMemo(() => product ? resolveBidBoxConfig(product) : null, [product]);
  const verifiedDimensions = bidBoxConfig?.dimensionsAndCapacity || (product as any)?.dimensionsAndCapacity;
  const hasVerifiedPackaging = Boolean(
    product && (
      isPackaging ||
      product.isBidBox ||
      product.category === 'packaging' ||
      product.category === 'celebration-boxes' ||
      Boolean(verifiedDimensions)

    )
  );
  const [photoViewerOpen, setPhotoViewerOpen] = useState(false);
  const [showVarietyComparison, setShowVarietyComparison] = useState(false);
  const [presentationView, setPresentationView] = useState<'closed' | 'inside'>('closed');
  const photoViewerOpener = useRef<HTMLButtonElement | null>(null);
  const mainPhotoRef = useRef<HTMLImageElement | null>(null);
  const { savedIds, setSaved } = useSavedProducts();
  const { view } = useCatalogActivity();
  const isSaved = !!id && savedIds.includes(id);
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  const isGiftProduct = product?.category === 'hampers' || product?.category === 'deals' || product?.category === 'combos' || product?.id?.includes('hamper') || product?.id?.includes('gift') || product?.id?.includes('deal');
  const galleryImages = useMemo(() => product ? productMedia.images.map(src => ({ src, alt: product.seo?productSeo(product,language).imageAlt:t(`imageAlt.${product.id}`, getLocalized(product, 'name', language)) })) : [], [product, productMedia.images, language, t]);
  const galleryKey = productMedia.images.join('\u0000');
  const activeGalleryIndex = clampPhotoIndex(activeGalleryIdx, galleryImages.length);
  useEffect(() => { setActiveGalleryIdx(current => clampPhotoIndex(current, productMedia.images.length)); setImageError(false); }, [galleryKey, productMedia.images.length]);

  useIsomorphicLayoutEffect(() => {
    claimProductTransitionTarget(product?.id, mainPhotoRef.current);
  }, [product?.id]);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (id) {
      view(id);
      recordFunnelEvent('view_item', { productId: id, category: product?.category });
    }
    setImageError(false);
    setActiveGalleryIdx(0);
    setGallerySwitched(false);
    setPhotoViewerOpen(false);
    setShareStatus('idle');
  }, [id, view, product?.category]);

  const handleSave = (next: boolean) => { if (id) setSaved(id, next); };

  const handleShare = async () => {
    if (!product) return;
    const url = window.location.href;
    const title = getLocalized(product, 'name', language);
    const result = await shareProductLink({ title, text: `${title} — AllBarka`, url });
    if (result === 'copied') {
      setShareStatus('copied');
      window.setTimeout(() => setShareStatus((prev) => (prev === 'copied' ? 'idle' : prev)), 3000);
    } else if (result === 'shared' || result === 'cancelled') {
      setShareStatus('idle');
    } else {
      setShareStatus('failed');
    }
  };

  // Related selections from the current catalogue
  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const sameCategory = PRODUCTS.filter((p) => p.active !== false && p.id !== product.id && p.category === product.category);
    const otherBestsellers = PRODUCTS.filter((p) => p.active !== false && p.id !== product.id && p.category !== product.category);
    return [...sameCategory, ...otherBestsellers].slice(0, 4);
  }, [product, PRODUCTS]);

  const disabledLabels = useMemo(
    () =>
      new Set(
        Array.isArray(product?.variants)
          ? product.variants.filter(v => v && v.available === false).map(v => v.label)
          : []
      ),
    [product?.variants]
  );

  const weights = useMemo(
    () =>
      product ? sortAndDedupePortions(Object.keys(product.prices || {}).filter(w => !disabledLabels.has(w) && Number.isFinite(product.prices[w]) && product.prices[w] > 0)) : [],
    [product, disabledLabels]
  );


  const hasCustomPriceOption = Boolean(
    product && supportsCustomWeight(product)
  );
  const isQuoteOnly = Boolean(
    product && (product.quoteOnly || product.orderMode === 'inquiry_quote' || (weights.length === 0 && !hasCustomPriceOption))
  );



  let customSelection: ReturnType<typeof resolveCustomWeight> | null = null;
  if (product && customWeightSelected) {
    try {
      customSelection = resolveCustomWeight(product, customGrams);
    } catch {
      /* Input shows the reason. */
    }
  }
  const selectedWeight = customWeightSelected ? customSelection?.label || '' : (weights.includes(selectedWeightLabel) ? selectedWeightLabel : weights[0]) || '';
  const isFilledPackaging = Boolean(isPackaging && isFilledPackagingVariant(selectedWeight));
  const requiresInquiry = isQuoteOnly || isFilledPackaging;
  const candidatePrice = customWeightSelected ? customSelection?.price : (selectedWeight ? product?.prices?.[selectedWeight] : undefined);
  const priceToUse = typeof candidatePrice === 'number' && Number.isFinite(candidatePrice) && candidatePrice > 0 ? candidatePrice : null;
  const unit = !isQuoteOnly && priceToUse ? unitPrice(priceToUse, selectedWeight) : null;

  const { moqPieces, minUnits: resolvedMinUnits, displayText: moqDisplayText } = useMemo(() => {
    if (!product) return { moqPieces: 1 as number | null, minUnits: 1 as number | null, displayText: null as string | null };
    return getPackagingMoqDisplay(product, selectedWeight || undefined);
  }, [product, selectedWeight]);

  const minUnits = resolvedMinUnits ?? 1;
  const maxUnits = isPackaging ? 10000 : 50;

  useEffect(() => {
    if (!product) return;
    const catalogChanged = appliedProduct.current !== product;
    appliedProduct.current = product;
    if (appliedHandoff.current !== handoffRouteKey) {
      appliedHandoff.current = handoffRouteKey;
      const initialVariant = navigationHandoff?.variant || weights[0] || '';
      const initialMinimum = getPackagingMoqDisplay(product, initialVariant || undefined).minUnits ?? 1;
      setSelectedWeightLabel(initialVariant);
      setCustomWeightSelected(!navigationHandoff?.variant && product.commerce?.quantityMode === 'custom');
      setCustomGrams(String(product.commerce?.custom?.min ?? 100));
      setQuantity(navigationHandoff?.requested ? navigationHandoff.quantity : Math.max(1, initialMinimum));
      setSelectionReviewRequired(Boolean(navigationHandoff?.needsReview));
      return;
    }
    if (!customWeightSelected && selectedWeightLabel && !weights.includes(selectedWeightLabel)) {
      setSelectedWeightLabel(weights[0] || '');
      setSelectionReviewRequired(true);
    }
    const clampedQuantity = Math.max(minUnits, Math.min(maxUnits, quantity));
    if (clampedQuantity !== quantity) {
      setQuantity(clampedQuantity);
      if (catalogChanged) setSelectionReviewRequired(true);
    }
  }, [product, handoffRouteKey, navigationHandoff, weights, selectedWeightLabel, customWeightSelected, minUnits, maxUnits, quantity]);

  if (!product && catalogLoading) {
    return <ProductDetailSkeleton />;
  }

  if (!product) {
    return (
      <div className="pdp-empty w-full min-h-[70vh] bg-[var(--color-base,#F6F1EA)] flex items-center justify-center py-20 px-4 select-none">
        <div className="max-w-lg w-full bg-[var(--color-surface,#FFFCF7)] border border-[var(--color-gold,#C7982F)]/30 rounded-3xl p-8 sm:p-12 shadow-sm text-center">
          <div className="w-16 h-16 rounded-full bg-[var(--color-emerald,#042821)]/5 border border-[var(--color-gold,#C7982F)]/30 flex items-center justify-center mx-auto mb-4 text-[var(--color-gold,#C7982F)]">
            <Sparkles size={28} />
          </div>
          <span className="text-[10px] font-bold text-[var(--color-gold,#C7982F)] block mb-2">
            AllBarka Reserve
          </span>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[var(--color-ink,#29231D)] mb-3">
            {t('pdp.notFound')}
          </h1>
          <p className="text-sm text-[var(--color-ink,#29231D)]/70 mb-8 leading-relaxed max-w-sm mx-auto">
            {t('pdp.notFoundCopy')}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => navigate('/shop')}
              className="w-full sm:w-auto px-6 py-3 rounded-full bg-[var(--color-emerald,#042821)] text-[var(--color-surface,#FFFCF7)] text-xs font-bold hover:bg-[#03201A] transition-colors border border-[var(--color-gold,#C7982F)]/40 shadow-sm"
            >
              {t('shop')}
            </button>
            <button
              onClick={() => navigate('/')}
              className="w-full sm:w-auto px-6 py-3 rounded-full bg-white text-[var(--color-ink,#29231D)] text-xs font-bold border border-[var(--color-gold,#C7982F)]/30 hover:border-[var(--color-gold,#C7982F)] transition-colors"
            >
              {t('home')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleAddToCart = () => {
    if (isQuoteOnly || !selectedWeight || !priceToUse) return;
    if (isPackaging && isFilledPackagingVariant(selectedWeight)) {
      openCustomQuoteModal({ productId: product.id, variantLabel: selectedWeight, mode: 'filled', quantity });
      return;
    }
    const finalQuantity = Math.max(minUnits, Math.min(maxUnits, quantity));
    addToCart({
      id: `${product.id}-${selectedWeight}`,
      productId: product.id,
      name_en: product.name_en,
      name_ur: product.name_ur,
      name_ar: product.name_ar,
      slug: product.id,
      image: getProductImage(product),
      selectedWeight: selectedWeight,
      unitPrice: priceToUse,
      price: priceToUse,
      quantity: finalQuantity,
      wholesale: false,
    });


  };

  const siteOrigin = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://allbarka.com';

  return (
    <div dir={language === 'en' ? 'ltr' : 'rtl'} data-product-kind={isPackaging ? 'packaging' : 'food'} className="pdp-editorial w-full bg-[var(--color-base,#F6F1EA)] pt-1 sm:pt-4 pb-24">
      <SEO
        title={productSeo(product,language).title}
        description={productSeo(product,language).description}
        canonicalPath={`/product/${product.id}`}
        type="product"
        image={productSeo(product,language).image||productMedia.images[0]}
        keywords={productSeo(product,language).keywords}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: getLocalized(product, 'name', language),
          image: productMedia.images.map(src => new URL(src, siteOrigin).href),
          description: getLocalized(product, 'desc', language),
          sku: product.id,
          brand: {
            '@type': 'Brand',
            name: 'AllBarka'
          },
          ...(!isQuoteOnly && priceToUse ? { offers: {
            '@type': 'Offer',
            url: `${siteOrigin}/product/${product.id}`,
            priceCurrency: 'PKR',
            price: priceToUse,
            itemCondition: 'https://schema.org/NewCondition'
          } } : {})
        }}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-center">
          <button
            type="button"
            data-pdp-back-btn="true"
            onClick={() => {
              const target = typeof window !== 'undefined' && window.history.length > 1 ? -1 : `/shop/${product.category}`;
              navigateBackFromProductWithTransition(navigate, target, {
                productId: product.id,
                sourceElement: mainPhotoRef.current,
              });
            }}
            className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-xs font-medium text-[var(--color-text-secondary,#635B52)] transition-colors hover:text-[var(--color-accent-text,#806326)] cursor-pointer"
          >
            <ArrowLeft size={15} className="rtl-flip shrink-0" aria-hidden="true" />
            <span dir="auto">{language === 'ur' ? 'واپس کلیکشن پر' : language === 'ar' ? 'العودة إلى المتجر' : 'Back to collection'}</span>
          </button>
        </div>
        
        {selectionReviewRequired && <p role="status" className="pdp-handoff-review mb-5 rounded-xl border border-[var(--color-border-accent)] bg-[var(--color-surface)] px-4 py-3 text-sm leading-6 text-[var(--color-text-primary)]">{t('pdp.handoffReview')}</p>}
        <div className="pdp-composition grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-10 lg:gap-14 items-start">
          
          {/* Left: Product Visual Showcase */}
          <div className="pdp-gallery flex flex-col gap-3 lg:sticky lg:top-28">
            <div
              className="pdp-main-photo relative -mx-4 aspect-[5/4] overflow-hidden bg-[var(--color-surface,#FFFCF7)] flex items-center justify-center group cursor-zoom-in sm:mx-0 sm:aspect-square sm:rounded-3xl sm:border sm:border-[var(--color-gold,#C7982F)]/30 sm:shadow-sm sm:p-6"
              data-hover-zoom="false"
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse' && !imageError) {
                  event.currentTarget.dataset.hoverZoom = 'true';
                }
              }}
              onPointerMove={(event) => {
                if (event.pointerType !== 'mouse' || imageError || !mainPhotoRef.current) return;
                const rect = event.currentTarget.getBoundingClientRect();
                if (rect.width <= 0 || rect.height <= 0) return;
                const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
                const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
                mainPhotoRef.current.style.setProperty('--zoom-x', `${x.toFixed(1)}%`);
                mainPhotoRef.current.style.setProperty('--zoom-y', `${y.toFixed(1)}%`);
                event.currentTarget.dataset.hoverZoom = 'true';
              }}
              onPointerLeave={(event) => {
                event.currentTarget.dataset.hoverZoom = 'false';
                if (mainPhotoRef.current) {
                  mainPhotoRef.current.style.removeProperty('--zoom-x');
                  mainPhotoRef.current.style.removeProperty('--zoom-y');
                }
              }}
              onClick={() => {
                if (!imageError && (product.image !== null || productMedia.images.length > 0)) {
                  setPhotoViewerOpen(true);
                }
              }}
            >
              <BoxLidReveal key={product.id} product={product} />
              {/* Save and share sit on the photo as quiet icons (1 Dec 2026 audit); clicks here never open the viewer. */}
              <div
                className="pdp-photo-actions absolute end-3 top-3 z-[5] flex flex-col gap-2 sm:end-4 sm:top-4"
                onClick={(event) => event.stopPropagation()}
                onPointerMove={(event) => event.stopPropagation()}
              >
                <PulseHeart variant="icon" liked={isSaved} onChange={handleSave} label={t('wishlist', 'Wishlist')} savedLabel={t('savedProduct', 'Saved')} />
                <div className="relative">
                  <button
                    type="button"
                    data-pdp-share-btn
                    onClick={handleShare}
                    aria-label={t('shareItem', 'Share Item')}
                    title={t('shareItem', 'Share Item')}
                    className="pdp-photo-action inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#C7982F]/45 bg-[#FFFCF7]/92 text-[#1E3A2B] backdrop-blur-sm transition-colors hover:text-[#9A6F12] focus-ring cursor-pointer dark:bg-[#131A18]/80 dark:text-[#F6F1EA] dark:hover:text-[#E4C783]"
                  >
                    <Share2 size={17} aria-hidden="true" />
                  </button>
                  <span
                    role="status"
                    aria-live="polite"
                    data-pdp-share-status={shareStatus}
                    className={`pointer-events-none absolute end-[calc(100%+8px)] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-[#042821] px-3 py-1 text-[11px] font-semibold text-[#FFFCF7] shadow-sm transition-opacity duration-200 ${shareStatus === 'copied' || shareStatus === 'failed' ? 'opacity-100' : 'opacity-0'}`}
                  >
                    {shareStatus === 'copied' ? t('shareCopied', 'Link copied') : shareStatus === 'failed' ? t('shareFailed', 'Could not share') : ''}
                  </span>
                </div>
              </div>
              {imageError || (product.image === null && productMedia.images.length === 0) ? (
                <div className="pdp-photo-fallback w-full h-full flex flex-col items-center justify-center p-8 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-[var(--color-gold,#C7982F)]/20 border border-[var(--color-gold,#C7982F)]/40 flex items-center justify-center text-[var(--color-gold,#C7982F)] mb-4">
                    <Sparkles size={28} />
                  </div>
                  <span className="text-xs font-bold text-[var(--color-gold,#C7982F)]">AllBarka Reserve Lot</span>
                  <span className="text-lg font-serif font-bold text-[var(--color-ink,#29231D)] mt-1">{getLocalized(product, 'name', language)}</span>
                </div>
              ) : (
                <img
                  key={gallerySwitched ? activeGalleryIndex : 'initial'}
                  data-gallery-fade={gallerySwitched ? 'true' : undefined}
                  ref={mainPhotoRef}
                  src={galleryImages[activeGalleryIndex]?.src || productMedia.images[0]}
                  alt={galleryImages[activeGalleryIndex]?.alt || t(`imageAlt.${product.id}`, getLocalized(product, 'name', language))}
                  width={960}
                  height={960}
                  referrerPolicy="no-referrer"
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  onError={() => setImageError(true)}
                  style={product.mediaFocalPoint ? { objectPosition: `${product.mediaFocalPoint.x * 100}% ${product.mediaFocalPoint.y * 100}%` } : undefined}
                  className={`pdp-hover-zoom-img w-full h-full object-cover ${product.cropMode === 'cover' ? 'sm:object-cover' : 'sm:object-contain'} sm:rounded-2xl`}
                />
              )}
            </div>

            {/* Clean metadata strip BELOW the image frame (no text overlays on the photo) */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex flex-wrap items-center gap-2">
                {getLocalized(product, 'tag', language) && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-sans font-medium bg-[var(--color-primary,#042821)] text-[var(--color-text-on-emerald,#FFFCF7)] border border-[var(--color-accent,#C7982F)]/45">
                    {getLocalized(product, 'tag', language)}
                  </span>
                )}
                {product.badge && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-sans font-medium bg-[#C7982F]/18 text-[#806326] dark:text-[#E4C783] border border-[#C7982F]/35">
                    {product.badge}
                  </span>
                )}
                {getLocalized(product, 'origin', language) && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white dark:bg-[#1A201E] text-[var(--color-text-primary,#29231D)] dark:text-[var(--color-text-primary,#F6F1EA)] border border-[var(--color-accent,#C7982F)]/30">
                    {getLocalized(product, 'origin', language)}
                  </span>
                )}
              </div>
              {isGiftProduct && (
                <p className="text-[10px] italic text-[#635B52] dark:text-[#A8A199]">
                  {t('pdp.presentationNote')}
                </p>
              )}
            </div>

            <button type="button" aria-haspopup="dialog" aria-expanded={photoViewerOpen} onClick={event => { photoViewerOpener.current = event.currentTarget; setPhotoViewerOpen(true); }} className="focus-ring inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-5 text-xs font-semibold text-[var(--color-accent-text)]" dir="ltr"><Maximize2 size={16} aria-hidden="true" /><span dir="auto">{t('gallery.viewPhotos')}</span>{!isSingleImageCatalogProduct(product) && <bdi className="text-[var(--color-text-secondary)]">({galleryImages.length})</bdi>}</button>

            {/* Gift image gallery thumbnails */}
            {galleryImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1" dir="ltr" role="group" aria-label={t('gallery.photos')}>
                {galleryImages.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => { setImageError(false); setGallerySwitched(true); setActiveGalleryIdx(idx); }}
                    className={`shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      activeGalleryIndex === idx
                        ? 'border-[#C7982F] shadow-sm'
                        : 'border-[var(--color-border)] opacity-60 hover:opacity-100 hover:border-[#C7982F]/50'
                    }`}
                    aria-label={t('viewer.select').replace('{number}', String(idx + 1))}
                    aria-pressed={activeGalleryIndex === idx}
                  >
                    <img
                      src={img.src}
                      alt={img.alt}
                      width={64}
                      height={64}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
            <ProductVideo videoUrl={productMedia.videoUrl} poster={productMedia.videoPoster || productMedia.images[0]} productName={getLocalized(product, 'name', language)} />

            {/* Packaging Preview & Scale Guide (Rendered strictly for products with verified packaging or dimensions) */}
            {hasVerifiedPackaging && (
              <div className="pdp-packaging-preview rounded-2xl bg-white dark:bg-[#1A201E] border border-[var(--color-accent,#C7982F)]/25 p-3.5 space-y-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[var(--color-accent-text,#806326)] dark:text-[var(--color-accent-text,#E4C783)]">
                    {t('pdp.packagingMode', 'Packaging & Arrival View')}
                  </span>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-neutral-100 dark:bg-zinc-800 border border-neutral-200 dark:border-zinc-700 text-[11px]">
                    <button
                      type="button"
                      data-view-mode="closed"
                      onClick={() => setPresentationView('closed')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-all ${presentationView === 'closed' ? 'bg-[#043327] text-white shadow-xs' : 'text-neutral-600 dark:text-neutral-400'}`}
                    >
                      {t('pdp.closedBox', 'Closed Box')}
                    </button>
                    <button
                      type="button"
                      data-view-mode="inside"
                      onClick={() => setPresentationView('inside')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-all ${presentationView === 'inside' ? 'bg-[#043327] text-white shadow-xs' : 'text-neutral-600 dark:text-neutral-400'}`}
                    >
                      {t('pdp.whatArrives', 'What Arrives Inside')}
                    </button>
                  </div>
                </div>

                {presentationView === 'inside' ? (
                  <div className="pdp-inside-breakdown rounded-xl bg-[#FAF9F5] dark:bg-zinc-900 border border-[var(--color-accent,#C7982F)]/20 p-3 space-y-2 text-xs">
                    <div className="flex items-start gap-2 text-neutral-700 dark:text-neutral-200">
                      <Package size={15} className="text-[#043327] dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{getLocalized(product, 'packagingDetails', language) || (product.isBidBox ? t('pdp.bidBoxInside', 'Individual keepsake compartments with protective wrap.') : t('pdp.airtightSeal', 'Food-grade protective seal for dispatch.'))}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    {getLocalized(product, 'packagingDetails', language) || (product.isBidBox ? t('pdp.closedBidBox', 'Boutique celebration keepsake presentation with gold accents.') : t('pdp.closedDesc', 'Artisan boutique packaging.'))}
                  </p>
                )}

                {/* Scale Guide relative to everyday items — strictly when verified dimensions exist */}
                {verifiedDimensions && (
                  <div data-scale-guide className="pt-2 border-t border-[var(--color-accent,#C7982F)]/15 flex items-center gap-2 text-[11px] text-neutral-600 dark:text-neutral-400">
                    <Info size={14} className="text-[#D4AF37] shrink-0" />
                    <span>{t('pdp.sizeComparison', 'Verified Dimensions')}: {verifiedDimensions}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Product Purchase Details */}
          <div className="pdp-purchase flex flex-col text-start">
            <div className="mb-4">
              <span className="text-[10px] font-bold text-[var(--color-accent-text,#806326)] dark:text-[var(--color-accent-text,#E4C783)] block mb-1.5">
                {t(isPackaging ? 'pdp.packagingEyebrow' : 'pdp.foodEyebrow')}
              </span>
              <h1 dir="auto" className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[var(--color-primary,#042821)] dark:text-[var(--color-text-primary,#F6F1EA)] leading-tight mb-2">
                {getLocalized(product, 'name', language)}
              </h1>
              <p dir="auto" className="hidden md:block whitespace-pre-line text-sm text-[var(--color-text-secondary,#635B52)] dark:text-[var(--color-text-secondary,#B4C0BC)] font-normal leading-relaxed">
                {getLocalized(product, 'desc', language)}
              </p>

              {!isPackaging && getLocalized(product, 'tasteProfile', language) && (
                <div className="pdp-food-notes hidden md:block mt-3 p-3 rounded-xl bg-[var(--color-surface,#FFFCF7)] dark:bg-[#1A201E] border border-[var(--color-accent,#C7982F)]/25 text-xs text-[var(--color-text-primary,#29231D)] dark:text-[var(--color-text-primary,#F6F1EA)]">
                  <span className="font-bold text-[var(--color-accent-text,#806326)] dark:text-[var(--color-accent-text,#E4C783)] text-[10px] block mb-0.5">
                    {t('tasteProfile')}
                  </span>
                  <span dir="auto">{getLocalized(product, 'tasteProfile', language)}</span>
                </div>
              )}

              <BundleContentsSummary product={product} />
              <BundleInsideList product={product} />
              {!readBundleFormat(product) && getLocalized(product, 'contents', language) && (
                <div className="hidden md:block mt-2.5 p-3 rounded-xl bg-[var(--color-surface,#FFFCF7)] dark:bg-[#1A201E] border border-[var(--color-accent,#C7982F)]/25 text-xs text-[var(--color-text-primary,#29231D)] dark:text-[var(--color-text-primary,#F6F1EA)]">
                  <span className="font-bold text-[var(--color-accent-text,#806326)] dark:text-[var(--color-accent-text,#E4C783)] text-[10px] block mb-0.5">
                    {t('packContents')}
                  </span>
                  <span dir="auto">{getLocalized(product, 'contents', language)}</span>
                </div>
              )}

              {product.isBidBox && bidBoxConfig && (
                <div className="mt-3 grid grid-cols-1 gap-2.5 rounded-2xl bg-[#FAF6EE] dark:bg-[#1A201E] border border-[#C7982F]/35 p-3.5 text-xs text-[var(--color-text-primary,#29231D)] dark:text-[var(--color-text-primary,#F6F1EA)]">
                  {bidBoxConfig.dimensionsAndCapacity && (
                    <div>
                      <strong className="text-[10px] text-[#8C6B1B] dark:text-[#E4C783] block">
                        {t('pdp.dimensions')}
                      </strong>
                      <span>{bidBoxConfig.dimensionsAndCapacity}</span>
                    </div>
                  )}
                  {bidBoxConfig.emptyOptionDetails && (
                    <div className="border-t border-[#C7982F]/20 pt-2">
                      <strong className="text-[10px] text-[#8C6B1B] dark:text-[#E4C783] block">
                        {t('pdp.emptyOption')}
                      </strong>
                      <span>{bidBoxConfig.emptyOptionDetails}</span>
                    </div>
                  )}
                  {bidBoxConfig.filledOptionDetails && (
                    <div className="border-t border-[#C7982F]/20 pt-2">
                      <strong className="text-[10px] text-[#8C6B1B] dark:text-[#E4C783] block">
                        {t('pdp.filledOption')}
                      </strong>
                      <span>{bidBoxConfig.filledOptionDetails}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
            
            {/* Price Row */}
            {isQuoteOnly ? <div className="my-5 rounded-xl border border-[var(--color-border-accent)] p-5 text-sm leading-7 text-[var(--color-text-secondary)]">{t('catalog.quoteDescription')}</div> : <>
            <div className="pdp-price-row flex flex-wrap items-baseline gap-x-4 gap-y-2 py-3 sm:py-4 border-y border-[var(--color-accent,#C7982F)]/25 mb-4 sm:mb-6">
              <span className="text-3xl sm:text-4xl font-serif font-bold text-[var(--color-text-price,#29231D)] dark:text-[var(--color-text-price,#F6F1EA)]">
                <bdi dir="ltr">{displayProductPrice(priceToUse)}</bdi>
              </span>
              <span className="text-xs font-semibold text-[#0E7A53] dark:text-[#28A745] bg-[#0E7A53]/10 px-2.5 py-1 rounded-full">
                {priceToUse && selectedWeight ? t('inStock', 'In Stock') : t('pdp.chooseValid')}
              </span>
              {isPackaging && moqPieces !== null && (
                <span className="text-xs font-semibold text-[#8C6B1B] bg-[#8C6B1B]/10 px-2.5 py-1 rounded-full border border-[#8C6B1B]/20">
                  {moqDisplayText || `MOQ: ${moqPieces} pcs (${minUnits} ${minUnits === 1 ? 'pack' : 'units'})`}
                </span>
              )}
            </div>

            {unit && <p className="mb-5 text-xs text-[var(--color-text-secondary)]"><bdi>Rs. {unit.amount.toLocaleString()} / {unit.unit}</bdi></p>}

            {/* Interactive Bid Box Empty vs Filled + Saved Pack Tiers */}
            {product.isBidBox && bidBoxConfig && (() => {
              const emptyTiers = bidBoxConfig.emptyTiers || [];
              const filledOptions = bidBoxConfig.filledOptions || [];
              const hasEmptyOptions = typeof bidBoxConfig.emptyUnitStarting === 'number' && bidBoxConfig.emptyUnitStarting > 0;
              const hasFilledOptions = filledOptions.length > 0 && typeof bidBoxConfig.filledMin === 'number' && typeof bidBoxConfig.filledMax === 'number';
              const hasEmptyTiers = emptyTiers.length > 0;
              const hasBulkSavings = emptyTiers.some(t => Boolean(t.discountBadge));
              const isSelectedEmpty = /^empty\b/i.test(selectedWeight.trim());

              if (!(hasEmptyOptions && hasFilledOptions) && !hasEmptyTiers) {
                return null;
              }

              return (
                <div className="mb-6 rounded-2xl border border-[#C7982F]/40 bg-white dark:bg-[#1A201E] p-4 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--color-primary,#042821)] dark:text-[#E4C783]">
                      {hasEmptyOptions && hasFilledOptions
                        ? t('pdp.boxMode')
                        : t('pdp.savedPacks')}
                    </span>
                    {hasBulkSavings && (
                      <span className="text-[11px] font-semibold text-[#8C6B1B]">
                        {t('pdp.bulkSavings')}
                      </span>
                    )}
                  </div>
                  {hasEmptyOptions && hasFilledOptions && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const firstEmptyWeight =
                            weights.find(w => /^empty\b/i.test(w.trim())) ||
                            emptyTiers[0]?.variantKey ||
                            weights[0] ||
                            '';
                          const idx = weights.indexOf(firstEmptyWeight);
                          setSelectedWeightLabel(weights[idx >= 0 ? idx : 0] || '');
                          setCustomWeightSelected(false);
                        }}
                        className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all ${
                          isSelectedEmpty
                            ? 'border-[#042821] bg-[#042821] text-white'
                            : 'border-[#C7982F]/35 bg-[#FAF6EE] text-[#042821]'
                        }`}
                      >
                        <Package size={16} className="text-[#E6C786] shrink-0" />
                        <div>
                          <div className="text-xs font-bold">{t('pdp.boxOnly')}</div>
                          <div className="text-[10px] opacity-80">
                            From Rs. {bidBoxConfig.emptyUnitStarting}/pc
                            {bidBoxConfig.emptyBulk100Unit
                              ? ` • 100+ pcs: Rs. ${bidBoxConfig.emptyBulk100Unit}/pc`
                              : ''}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const idx = weights.indexOf(filledOptions[0]?.variantKey || '');
                          setSelectedWeightLabel(weights[idx >= 0 ? idx : 0] || '');
                          setCustomWeightSelected(false);
                        }}
                        className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all ${
                          !isSelectedEmpty
                            ? 'border-[#04282F] bg-[#042821] text-white'
                            : 'border-[#C7982F]/35 bg-[#FAF6EE] text-[#042821]'
                        }`}
                      >
                        <Gift size={16} className="text-[#E6C786] shrink-0" />
                        <div>
                          <div className="text-xs font-bold">{t('pdp.filled')}</div>
                          <div className="text-[10px] opacity-80">
                            {bidBoxConfig.filledMin === bidBoxConfig.filledMax
                              ? `Rs. ${bidBoxConfig.filledMin?.toLocaleString()}`
                              : `Rs. ${bidBoxConfig.filledMin?.toLocaleString()} – Rs. ${bidBoxConfig.filledMax?.toLocaleString()}`}{' '}
                            ({bidBoxConfig.filledSummary})
                          </div>
                        </div>
                      </button>
                    </div>
                  )}

                  {isSelectedEmpty && hasEmptyTiers && (
                    <div className="pt-1">
                      <div className="text-[11px] font-semibold text-[#566B63] mb-1.5">
                        {hasBulkSavings
                          ? 'Saved Empty Box Pack Tiers (Per-Piece Rate by Pack Size):'
                          : 'Saved Empty Box Pack Sizes:'}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {emptyTiers.map(tier => {
                          const idx = weights.indexOf(tier.variantKey);
                          const active = selectedWeight === tier.variantKey;
                          return (
                            <button
                              key={tier.variantKey}
                              type="button"
                              onClick={() => {
                                if (idx >= 0) setSelectedWeightLabel(weights[idx]);
                                setCustomWeightSelected(false);
                              }}
                              className={`rounded-xl border p-2 text-left transition-all ${
                                active
                                  ? 'border-[#042821] bg-[#042821]/10 text-[#042821]'
                                  : 'border-[#C7982F]/30 bg-white text-[#566B63]'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold">{tier.qty >= 100 ? `${tier.qty}+ pcs` : `${tier.qty} pcs`}</span>
                                {tier.discountBadge && (
                                  <span className="rounded bg-emerald-700/15 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-800">
                                    {tier.discountBadge}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] font-bold text-[#8C6B1B] mt-0.5">
                                Rs. {tier.unitPrice}/box
                              </div>
                              <div className="text-[10px] opacity-75">
                                Pack: Rs. {tier.packPrice.toLocaleString()}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Weight Selector */}
            <div className="mb-6">
              <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                <span className="text-xs font-bold text-[var(--color-text-primary,#29231D)] dark:text-[var(--color-text-primary,#F6F1EA)]">
                  {t('weightSelector', 'Select Weight / Portion')}
                </span>
                {product.wholesale > 0 && <a href={buildHumanSupportWhatsAppUrl(`Wholesale enquiry: ${product.name_en}`)} target="_blank" rel="noreferrer" className="focus-ring inline-flex min-h-11 items-center text-xs font-semibold text-[var(--color-accent-text)] underline underline-offset-4">{t('shop.wholesaleEnquiry')}</a>}
              </div>

              <div className="flex flex-wrap gap-2.5">
                {weights.map((w, idx) => {
                  const isSelected = selectedWeight === w;
                  const showAllSizes = weights.length < 3 || moreSizesOpen || customWeightSelected || weights.indexOf(selectedWeight) >= 3;
                  if (idx >= 3 && !showAllSizes) return null;
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-pressed={isSelected && !customWeightSelected}
                      onClick={() => { setSelectedWeightLabel(weights[idx]); setCustomWeightSelected(false); }}
                      className={`min-h-[44px] min-w-[70px] px-5 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        isSelected && !customWeightSelected
                          ? 'bg-[var(--color-primary,#042821)] border-[var(--color-primary,#042821)] text-[var(--color-text-on-emerald,#FFFCF7)] shadow-sm' 
                          : 'bg-white dark:bg-[#1C2422] border-[var(--color-accent,#C7982F)]/30 text-[var(--color-text-primary,#29231D)] dark:text-[var(--color-text-primary,#F6F1EA)] hover:border-[var(--color-accent,#C7982F)]'
                      }`}
                    >
                      {w === 'Bundle' ? t('weight.bundle') : w}
                    </button>
                  );
                })}
                              {/* With fewer than three standard sizes nothing is folded away, so a custom-only product shows its input at once. */}
                {(weights.length < 3 || moreSizesOpen || customWeightSelected || weights.indexOf(selectedWeight) >= 3)
                  ? <CustomWeightInput product={product} selected={customWeightSelected} grams={customGrams} onSelect={() => setCustomWeightSelected(true)} onChange={setCustomGrams} />
                  : (weights.length > 3 || hasCustomPriceOption) && (
                    <button
                      type="button"
                      data-pdp-more-sizes
                      aria-expanded={false}
                      onClick={() => setMoreSizesOpen(true)}
                      className="focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-dashed border-[var(--color-accent,#C7982F)]/50 px-4 text-xs font-semibold text-[var(--color-accent-text,#806326)] hover:border-[var(--color-accent,#C7982F)]"
                    >
                      {t('pdp.moreSizes', 'More sizes')}
                      <ChevronDown size={14} aria-hidden="true" />
                    </button>
                  )}
              </div>
            </div>
            </>}

            {!isQuoteOnly && <dl className="pdp-selection-summary" aria-label={t('pdp.selection')}>
              <div><dt>{t('shop.portion')}</dt><dd dir="auto">{selectedWeight || t('pdp.chooseValid')}</dd></div>
              <div><dt>{t('pdp.quantity')}</dt><dd><bdi>{quantity}</bdi></dd></div>
              <div><dt>{t('pdp.selectionTotal')}</dt><dd aria-live="polite"><bdi dir="ltr">{displayProductPrice(priceToUse, quantity)}</bdi></dd></div>
            </dl>}
            {!isQuoteOnly && priceToUse && (() => {
              // Estimated delivery on the product page: what this pack adds to the bag against the free-delivery threshold.
              const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - (cartSubtotal + priceToUse * quantity));
              const progress = Math.min(1, (cartSubtotal + priceToUse * quantity) / FREE_SHIPPING_THRESHOLD);
              return <div data-pdp-delivery-hint className="-mt-1 mb-5" aria-live="polite">
                <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                  {remaining === 0 ? t('freeShippingUnlocked') : t('freeShippingHint').replace('{amount}', remaining.toLocaleString())}
                </p>
                <span aria-hidden="true" className="mt-2 block h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border,#E5DED3)]">
                  <span className="block h-full origin-left rounded-full bg-[linear-gradient(90deg,#042821,#C7982F)] transition-transform duration-500 rtl:origin-right" style={{ transform: `scaleX(${progress.toFixed(3)})` }} />
                </span>
              </div>;
            })()}
            {(product.isBidBox || product.priceIndicative) && <IndicativePriceNotice className="mb-4" />}

            {/* Quantity & Add to Cart (minimum 44px tap targets) */}
            <div ref={purchaseRef} className="flex flex-col gap-2.5 sm:gap-3 mb-5 sm:mb-8">
              {requiresInquiry ? <button type="button" onClick={() => openCustomQuoteModal({ productId: product.id, variantLabel: selectedWeight, mode: selectedWeight?.startsWith('Empty') ? 'empty' : 'filled', quantity: quantity })} className="focus-ring flex min-h-12 items-center justify-center rounded-xl border border-[#c7982f]/40 bg-[#1e3a2b] px-5 text-sm font-semibold text-[#fff8e9]">{t('catalog.requestQuote')}</button> : <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex items-center justify-center bg-white dark:bg-[#1C2422] border border-[var(--color-accent,#C7982F)]/35 rounded-xl h-12 px-2 shrink-0">
                  <button 
                    type="button"
                    onClick={() => setQuantity(Math.max(minUnits, quantity - 1))}
                    className="w-11 h-11 flex items-center justify-center text-[var(--color-text-primary,#29231D)] dark:text-white hover:text-[var(--color-accent,#C7982F)] transition-colors cursor-pointer text-lg font-bold"
                    aria-label={t('cart.decrease')}
                  >
                    -
                  </button>
                  <span className="w-10 text-center text-sm font-bold text-[var(--color-text-primary,#29231D)] dark:text-white">
                    <RollingNumber value={quantity} />
                  </span>
                  <button 
                    type="button"
                    onClick={() => setQuantity(Math.min(maxUnits, quantity + 1))}
                    className="w-11 h-11 flex items-center justify-center text-[var(--color-text-primary,#29231D)] dark:text-white hover:text-[var(--color-accent,#C7982F)] transition-colors cursor-pointer text-lg font-bold"
                    aria-label={t('cart.increase')}
                  >
                    +
                  </button>
                </div>

                <CartAddButton
                  productId={product.id}
                  portion={selectedWeight}
                  onAdd={handleAddToCart}
                  disabled={!priceToUse || !selectedWeight}
                  className="focus-ring flex-1 min-h-[48px] rounded-xl flex items-center justify-center gap-2.5 text-xs font-bold cursor-pointer shadow-sm bg-[var(--color-primary,#042821)] text-[var(--color-text-on-emerald,#FFFCF7)] border border-[var(--color-accent,#C7982F)]/40 hover:border-[var(--color-accent,#C7982F)]"
                >
                  {t('addToCartPrice', 'Add to Bag')} — <bdi dir="ltr">{displayProductPrice(priceToUse, quantity)}</bdi>
                </CartAddButton>
              </div>}

              {/* One-tap WhatsApp order: same product, size, quantity and price, with a reference the gateway can parse. */}
              {!requiresInquiry && priceToUse && selectedWeight && (
                <a
                  href={buildWhatsAppOrderUrl({
                    name: product.name_en,
                    size: selectedWeight,
                    quantity,
                    priceText: displayProductPrice(priceToUse, quantity),
                    productUrl: `https://allbarka.com/product/${product.id}`,
                  })}
                  target="_blank"
                  rel="noreferrer"
                  data-pdp-whatsapp-order
                  onClick={() => recordFunnelEvent('whatsapp_order_click', { productId: product.id, quantity })}
                  className="focus-ring flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#1F7A4D]/40 bg-transparent text-xs font-bold text-[#17603C] transition-colors hover:bg-[#1F7A4D]/10 dark:border-[#5FD39A]/40 dark:text-[#7EE2AE]"
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  <span>{t('pdp.orderWhatsApp', 'Order on WhatsApp')}</span>
                </a>
              )}

              {(product.isBidBox || product.category === 'gift-boxes' || product.category === 'bundles' || product.isBundle) && (
                <button
                  type="button"
                  onClick={() =>
                    openCustomQuoteModal({
                      productId: product.id,
                      variantLabel: selectedWeight,
                      mode: selectedWeight?.startsWith('Empty') ? 'empty' : 'filled',
                      quantity: quantity,
                    })
                  }
                  className="w-full min-h-[46px] rounded-xl border border-[#8C6B1B] bg-[#FAF6EE] hover:bg-[#8C6B1B] text-[#8C6B1B] hover:text-white flex items-center justify-center gap-2 text-xs font-bold transition-all shadow-xs"
                >
                  <MessageSquareQuote size={16} />
                  {t('pdp.quoteAction')}
                </button>
              )}
              
            </div>

            {/* Quick Guarantees Strip */}
            <div className="pdp-service-links hidden md:grid grid-cols-2 gap-3 mb-8 p-3.5 rounded-2xl bg-[var(--color-surface,#FFFCF7)] dark:bg-[#1A201E] border border-[var(--color-accent,#C7982F)]/25">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-secondary,#635B52)] dark:text-[var(--color-text-secondary,#B4C0BC)]">
                <Truck size={15} className="text-[var(--color-accent,#C7982F)] shrink-0" />
                <Link to="/policies" className="focus-ring">{t('pdp.deliveryDetails')}</Link>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-secondary,#635B52)] dark:text-[var(--color-text-secondary,#B4C0BC)]">
                <ShieldCheck size={15} className="text-[var(--color-accent,#C7982F)] shrink-0" />
                <a href="#pdp-product-details" className="focus-ring">{t('care.title')}</a>
              </div>
            </div>

            {/* Accordions for Sourcing, Storage, and Packaging */}
            <div id="pdp-product-details" className="mb-6 sm:mb-10">
              <ProductDetailAccordion product={product} defaultOpenKey={isPackaging ? 'packaging' : 'storage'} includeOverviewAndFaq isPackaging={isPackaging} />
              {!isPackaging && (
                <div className="mt-3 flex">
                  <button
                    type="button"
                    data-pdp-compare
                    onClick={() => setShowVarietyComparison(true)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[var(--color-accent-text)] hover:underline focus-ring"
                  >
                    <Sparkles size={13} />
                    <span>{t('variety.compareButton', 'Compare with other harvest varieties →')}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="pdp-guarantee mt-4 sm:mt-8 border-t border-[var(--color-accent,#C7982F)]/20 pt-4 sm:pt-8" hidden={isPackaging}>
              <div className="flex items-center gap-2 mb-4">
                <ShieldCheck size={20} className="text-[#C5A059]" />
                <h2 className="font-serif font-bold text-lg text-[var(--color-ink,#29231D)] dark:text-[#FFFCF7]">
                  {t('freshGuarantee', 'The AllBarka Guarantee')}
                </h2>
              </div>
              <TrustBadges />
            </div>

          </div>
        </div>

        {/* ── RELATED HARVESTS STRIP ({t('pdp.relatedEyebrow')}) ───────────────── */}
        {relatedProducts.length > 0 && (
          <section className="pdp-related mt-8 sm:mt-20 pt-6 sm:pt-12 border-t border-[var(--color-accent,#C7982F)]/25">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-4 mb-5 sm:mb-8 text-left">
              <div>
                <span className="text-[10px] font-bold text-[var(--color-accent-text,#806326)] dark:text-[var(--color-accent-text,#E4C783)] block mb-1">
                  {t('pdp.relatedEyebrow')}
                </span>
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[var(--color-primary,#042821)] dark:text-[var(--color-text-primary,#F6F1EA)]">
                  {t('pdp.relatedTitle')}
                </h2>
              </div>
              <Link
                to="/shop"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-accent-text,#806326)] dark:text-[var(--color-accent-text,#E4C783)] hover:text-[var(--color-accent,#C7982F)] transition-colors"
              >
                <span>{t('viewFullHarvest')}</span>
                <ArrowRight size={14} className="rtl-flip" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-6 sm:overflow-visible sm:pb-0">
              {relatedProducts.map((rel) => {
                const firstWeight = Object.keys(rel.prices).find(label => rel.prices[label] > 0 && !rel.variants?.some(variant => variant.label === label && variant.available === false)) || '';
                const price = rel.prices[firstWeight];
                return (
                  <Link
                    key={rel.id}
                    to={`/product/${rel.id}`}
                    onClick={(event) => {
                      if (!shouldInterceptLinkClick(event) || !supportsViewTransitions()) return;
                      const img = event.currentTarget.querySelector<HTMLElement>('img');
                      if (!img) return;
                      event.preventDefault();
                      navigateToProductWithTransition(navigate, `/product/${rel.id}`, { productId: rel.id, sourceElement: img });
                    }}
                    className="group w-[162px] shrink-0 snap-start sm:w-auto bg-[var(--color-surface,#FFFCF7)] border border-[var(--color-gold,#C7982F)]/25 hover:border-[var(--color-gold,#C7982F)] rounded-2xl p-2.5 sm:p-4 flex flex-col justify-between transition-all duration-300 hover:shadow-md cursor-pointer text-left"
                  >
                    <div>
                      <div className="w-full aspect-[4/3] sm:aspect-square rounded-xl bg-[#FAF9F5] border border-[var(--color-gold,#C7982F)]/15 overflow-hidden flex items-center justify-center p-1.5 sm:p-3 mb-2 sm:mb-3 relative">
                        <img
                          src={mediaCover(rel)}
                          alt={t(`imageAlt.${rel.id}`, getLocalized(rel, 'name', language))}
                          width={960}
                          height={960}
                          className="w-full h-full object-cover rounded-lg group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                          decoding="async"
                          onError={(e) => { (e.target as HTMLImageElement).src = '/images/product-placeholder.svg'; }}
                        />
                      </div>
                      {getLocalized(rel, 'origin', language) && (
                        <span className="inline-block mb-1 text-[9px] font-bold text-[var(--color-accent-text,#806326)]">
                          {getLocalized(rel, 'origin', language)}
                        </span>
                      )}
                      <h3 dir="auto" className="mobile-card-title text-[13px] sm:text-sm font-serif font-bold text-[var(--color-text-primary)] transition-colors">
                        {getLocalized(rel, 'name', language)}
                      </h3>
                      <p dir="auto" className="hidden sm:block text-[11px] text-[var(--color-ink,#29231D)]/60 line-clamp-1 mt-0.5">
                        {getLocalized(rel, 'desc', language)}
                      </p>
                    </div>

                    <div className="pt-2 mt-2 sm:pt-3 sm:mt-3 border-t border-[var(--color-gold,#C7982F)]/15 flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-[var(--color-emerald,#042821)]">
                        {rel.quoteOnly || rel.orderMode === 'inquiry_quote' || !price ? t('catalog.requestQuote') : `Rs. ${price?.toLocaleString()}`}
                      </span>
                      <span className="hidden sm:flex text-[10px] font-bold text-[var(--color-accent-text,#806326)] group-hover:translate-x-0.5 transition-transform items-center gap-1">
                        {t('viewDetails')}
                        <ArrowRight size={11} className="rtl-flip" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

      </div>
      {photoViewerOpen && <Suspense fallback={<span className="sr-only" role="status">{t('viewer.loading')}</span>}><ProductPhotoViewer key={product.id} images={galleryImages} productName={getLocalized(product, 'name', language)} hideSingleImageCounter={isSingleImageCatalogProduct(product)} initialIndex={activeGalleryIndex} restoreFocusTo={photoViewerOpener.current} onClose={() => setPhotoViewerOpen(false)} onIndexChange={index => { setActiveGalleryIdx(index); setImageError(false); }} /></Suspense>}
      {showVarietyComparison && (
        <Suspense fallback={null}>
          <VarietyComparisonModal
          product={product}
          onClose={() => setShowVarietyComparison(false)}
        />
        </Suspense>
      )}
      {!isQuoteOnly && !requiresInquiry && <PdpStickyBuyBar targetRef={purchaseRef} name={getLocalized(product, 'name', language)} portion={selectedWeight} totalText={displayProductPrice(priceToUse, quantity)} disabled={!priceToUse || !selectedWeight} onAdd={handleAddToCart} whatsappHref={priceToUse && selectedWeight ? buildWhatsAppOrderUrl({ name: product.name_en, size: selectedWeight, quantity, priceText: displayProductPrice(priceToUse, quantity), productUrl: `https://allbarka.com/product/${product.id}` }) : undefined} onWhatsApp={() => recordFunnelEvent('whatsapp_order_click', { productId: product.id, quantity })} />}
    </div>
  );
}
