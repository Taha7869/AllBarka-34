import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import SEO from '../../components/SEO';
import { useCatalogProducts } from '../../contexts/CatalogContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { PRODUCTS, getProductImage } from '../../data/products';
import { resolveCategorySlug } from '../../config/categories';
import { getLocalized } from '../../utils/localize';
import { awardCopy } from '../awardCopy';
import { useAwardContext } from '../AwardLayout';
import PlateCard from '../PlateCard';
import PurchasePanel from '../PurchasePanel';
import { formatRs, plateLabel, plateOffer, productVisual } from '../plates';
import { ap } from '../paths';

/** A product page in the Dastarkhwan style. Packaging, bid boxes and quotes keep the live page's full option logic. */
export default function AwardProduct() {
  const { id = '' } = useParams<{ id: string }>();
  const { language } = useLanguage();
  const copy = awardCopy(language);
  const { openPlate, handleAddToCart } = useAwardContext() || ({} as ReturnType<typeof useAwardContext>);
  const catalog = useCatalogProducts();
  const source = catalog.length ? catalog : PRODUCTS;
  const product = useMemo(() => source.find(p => p.id === id) || PRODUCTS.find(p => p.id === id), [source, id]);
  const [photo, setPhoto] = useState(0);
  const buyRef = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);
  useEffect(() => {
    const el = buyRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setShowBar(!entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [product?.id]);

  if (!product || product.active === false) {
    return (
      <section className="ab-pdp ab-pdp--missing" data-testid="award-product-missing">
        <SEO title="AllBarka preview" description="Private preview of the next AllBarka storefront." canonicalPath={ap(`/product/${id}`)} noindex={true} />
        <p className="ab-eyebrow">AllBarka</p>
        <h1 className="ab-display ab-pdp__title">{copy.sheet.unavailable}</h1>
        <Link className="ab-btn" to={ap('/shop')}>{copy.product.back}</Link>
      </section>
    );
  }

  const offer = plateOffer(product);
  const visual = productVisual(product);
  const name = plateLabel(product.id, language, product);
  const photos = [...new Set([getProductImage(product), ...(product.galleryImages || [])].filter(Boolean))].slice(0, 5);
  const details = [
    { key: 'about', title: copy.product.about, text: getLocalized(product, 'desc', language) },
    { key: 'contents', title: copy.product.contents, text: getLocalized(product, 'contents', language) },
    { key: 'storage', title: copy.product.storage, text: getLocalized(product, 'storageTips', language) },
    { key: 'packaging', title: copy.product.packaging, text: getLocalized(product, 'packagingDetails', language) },
    { key: 'allergens', title: copy.product.allergens, text: getLocalized(product, 'allergenWarning', language) },
  ].filter(item => item.text && item.text.trim());
  const category = resolveCategorySlug(product.category) || product.category;
  const related = source
    .filter(p => p.id !== product.id && p.active !== false && (resolveCategorySlug(p.category) || p.category) === category)
    .slice(0, 4);

  return (
    <div data-testid="award-product">
      <SEO title={`${product.name_en} preview`} description="Private preview of the next AllBarka storefront." canonicalPath={ap(`/product/${product.id}`)} noindex={true} />
      <section className="ab-pdp" aria-labelledby="ab-pdp-title">
        <div className="ab-pdp__grid">
          <div className="ab-pdp__media">
            <div className="ab-pdp__stage" data-cutout={visual.cutout && photo === 0 ? 'true' : 'false'}>
              <img src={photo === 0 ? visual.src : photos[photo]} alt={name} width={820} height={680} decoding="async" fetchPriority="high" />
            </div>
            {photos.length > 1 && (
              <div className="ab-thumbs" role="group" aria-label={name}>
                {photos.map((src, i) => (
                  <button key={src} type="button" aria-pressed={photo === i} onClick={() => setPhoto(i)} aria-label={`${name} ${i + 1}`}>
                    <img src={i === 0 ? visual.src : src} alt="" loading="lazy" width={96} height={96} />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="ab-pdp__panel">
            <Link className="ab-link ab-pdp__back" to={ap('/shop')}><ArrowLeft size={16} aria-hidden="true" className="ab-flip" />{copy.product.back}</Link>
            <p className="ab-eyebrow">AllBarka</p>
            <h1 id="ab-pdp-title" className="ab-display ab-pdp__title">{name}</h1>
            <div className="ab-pdp__buy" ref={buyRef}>
              {offer.mode === 'add' ? (
                <PurchasePanel id={product.id} offer={offer} onAdd={(pid, portion, qty) => handleAddToCart?.(pid, portion, qty)} idPrefix="ab-pdp" />
              ) : (
                <>
                  {offer.minPrice > 0 && <p className="ab-pdp__from">{copy.sheet.from} <bdi dir="ltr">{formatRs(offer.minPrice)}</bdi></p>}
                  {offer.mode === 'unavailable'
                    ? <p className="ab-sheet__note">{copy.sheet.unavailable}</p>
                    : <Link className="ab-btn ab-sheet__cta" to={`/product/${encodeURIComponent(product.id)}`}>{offer.mode === 'quote' ? copy.sheet.quote : copy.product.liveOptions}</Link>}
                </>
              )}
              <p className="ab-sheet__note">{copy.sheet.delivery}</p>
            </div>
          </div>
        </div>
      </section>

      {offer.mode === 'add' && showBar && (
        <div className="ab-buybar">
          <span><span className="ab-buybar__name">{name}</span><bdi dir="ltr">{formatRs(offer.minPrice)}</bdi></span>
          <button type="button" className="ab-btn" onClick={() => buyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>{copy.sheet.add}</button>
        </div>
      )}

      {details.length > 0 && (
        <section className="ab-pdp__details ab-tone-cream" aria-label={copy.product.about}>
          <dl>
            {details.map(item => (
              <div key={item.key} className="ab-pdp__fact" data-kind={item.key}>
                <dt>{item.title}</dt>
                <dd>{item.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {related.length > 0 && (
        <section className="ab-shop ab-tone-cream ab-related" aria-labelledby="ab-related-t">
          <h2 id="ab-related-t" className="ab-display ab-related__title">{copy.product.pairs}</h2>
          <div className="ab-grid">
            {related.map(p => <PlateCard key={p.id} product={p} onOpen={pid => openPlate?.(pid)} />)}
          </div>
        </section>
      )}
    </div>
  );
}
