import { usePrefersReducedMotion as useReducedMotion } from '../hooks/usePrefersReducedMotion';
import { productSeo } from '../lib/productSeo';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Product } from '../types';
import { useProductMedia } from '../contexts/ProductMediaContext';
import { clampPhotoIndex } from '../lib/productPhotoViewer';
import { CARD_IMAGE_SIZES, srcSetFor } from '../lib/responsiveImage';
import { getLocalized } from '../utils/localize';
import { useLanguage } from '../contexts/LanguageContext';
import {
  claimReturnCardTransitionTarget,
  navigateToProductWithTransition,
  shouldInterceptLinkClick,
  supportsViewTransitions,
} from '../lib/viewTransitions';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** Native scrolling keeps image swipes independent of the surrounding product row. */
export default function ProductImageGallery({ product, linkToDetails = true, sizes = CARD_IMAGE_SIZES }: { product: Product; linkToDetails?: boolean; sizes?: string }) {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const viewport = useRef<HTMLDivElement>(null);
  const activeImgRef = useRef<HTMLImageElement | null>(null);
  const [selected, setSelected] = useState(0);
  const [previewing, setPreviewing] = useState(false);
  const [browsed, setBrowsed] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const { images } = useProductMedia(product);
  const active = clampPhotoIndex(selected, images.length);
  const activeIndex = useRef(active);
  activeIndex.current = active;
  const galleryKey = images.join('\u0000');

  useIsomorphicLayoutEffect(() => {
    claimReturnCardTransitionTarget(product.id, activeImgRef.current);
  }, [product.id, active]);
  useEffect(() => {
    setPreviewing(false);
    setBrowsed(false);
    setPreviewFailed(false);
    setSelected(current => clampPhotoIndex(current, images.length));
    const track = viewport.current;
    if (track) track.scrollTo({ left: activeIndex.current * track.clientWidth, behavior: 'instant' });
  }, [galleryKey, images.length]);
  const goTo = (index: number) => {
    if (images.length === 0) return;
    setPreviewing(false);
    setBrowsed(true);
    const next = (index + images.length) % images.length;
    setSelected(next);
    viewport.current?.scrollTo({ left: next * viewport.current.clientWidth, behavior: reduceMotion ? 'instant' : 'smooth' });
  };
  if (product.image === null && images.length === 0) {
    return <div className="product-gallery flex aspect-square items-center justify-center rounded-2xl border border-[#c7982f]/30 bg-[#f3efe5]" role="img" aria-label={`${getLocalized(product, 'name', language)} — AllBarka`}>
      <div className="flex flex-col items-center gap-3 text-center text-[#1e3a2b]">
        <span className="font-serif text-3xl tracking-tight">AllBarka</span>
        <span className="h-px w-20 bg-[#c7982f]/70" aria-hidden="true" />
        <span className="text-[10px] font-semibold text-[#94732e]">The collection</span>
      </div>
    </div>;
  }
  return (
    <div className="product-gallery" data-previewing={previewing && !reduceMotion && !previewFailed && active === 0 && !browsed}
      role="group" aria-label={`${getLocalized(product, 'name', language)} — ${t('gallery.photos')}`}
      onPointerEnter={event => {
        if (event.pointerType === 'mouse' && !reduceMotion && active === 0 && !browsed && images.length > 1
          && window.matchMedia('(hover: hover) and (pointer: fine)').matches) setPreviewing(true);
      }}
      onPointerLeave={() => setPreviewing(false)}
      onPointerDown={() => { setPreviewing(false); setBrowsed(true); }}
      onFocusCapture={() => setPreviewing(false)}
      onMouseDown={event => event.stopPropagation()} onTouchStart={event => event.stopPropagation()}>
      <div ref={viewport} className="product-gallery-track" dir="ltr"
        onScroll={event => { const width = event.currentTarget.clientWidth; if (width > 0) {
          const next = Math.max(0, Math.min(images.length - 1, Math.round(event.currentTarget.scrollLeft / width)));
          if (next !== activeIndex.current) { setPreviewing(false); setBrowsed(true); }
          setSelected(next);
        } }}>
        {images.map((src, index) => {
          const photo = <img ref={index === active ? activeImgRef : undefined} src={src} srcSet={srcSetFor(src)} sizes={srcSetFor(src) ? sizes : undefined} width={960} height={960} alt={`${product.seo?productSeo(product,language).imageAlt:t(`imageAlt.${product.id}`, getLocalized(product, 'name', language))} — ${index + 1}`}
              loading="lazy" decoding="async" draggable={false}
              style={{ objectPosition: product.mediaFocalPoint ? `${Math.round(product.mediaFocalPoint.x * 100)}% ${Math.round(product.mediaFocalPoint.y * 100)}%` : undefined, objectFit: product.cropMode === 'contain' ? 'contain' : 'cover' }} onError={event => { if (!event.currentTarget.src.endsWith('/images/product-placeholder.svg')) { event.currentTarget.removeAttribute('srcset'); event.currentTarget.src = '/images/product-placeholder.svg'; } }} />;
          return linkToDetails ? <Link key={src} to={`/product/${product.id}`} className="product-gallery-slide focus-ring" tabIndex={active === index ? 0 : -1}
            aria-label={`${getLocalized(product, 'name', language)} — ${index + 1}/${images.length}`}
            onClick={event => {
              if (!shouldInterceptLinkClick(event) || !supportsViewTransitions()) return;
              event.preventDefault();
              navigateToProductWithTransition(navigate, `/product/${product.id}`, {
                productId: product.id,
                sourceElement: event.currentTarget,
              });
            }}>{photo}</Link>
            : <div key={src} className="product-gallery-slide">{photo}</div>;
        })}
      </div>
      {images.length > 1 && previewing && !previewFailed && <img className="product-gallery-preview" src={images[1]} alt="" aria-hidden="true"
        decoding="async" draggable={false} onError={() => { setPreviewFailed(true); setPreviewing(false); }} />}
      {images.length > 1 && <>
        <button type="button" className="product-gallery-arrow product-gallery-prev focus-ring" onClick={() => goTo(active - 1)} aria-label={t('gallery.previous')}><ChevronLeft size={17} /></button>
        <button type="button" className="product-gallery-arrow product-gallery-next focus-ring" onClick={() => goTo(active + 1)} aria-label={t('gallery.next')}><ChevronRight size={17} /></button>
        <span aria-hidden="true" className="product-gallery-swipe-indicators">
          {images.map((_, index) => <i key={index} data-active={index === active ? 'true' : 'false'} />)}
        </span>
        <span className="product-gallery-counter sr-only" dir="ltr" role="status" aria-live="off" aria-label={`${t('gallery.photo')} ${active + 1}/${images.length}`} />
      </>}
    </div>
  );
}
