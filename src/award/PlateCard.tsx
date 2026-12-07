import React from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import type { Product } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { awardCopy } from './awardCopy';
import { formatRs, plateLabel, plateOffer, productVisual } from './plates';
import { ap } from './paths';

/** A product as a plate: the photo opens the quick sheet, the name opens its page. */
export default function PlateCard({ product, onOpen }: { product: Product; onOpen: (id: string) => void }) {
  const { language } = useLanguage();
  const copy = awardCopy(language);
  const offer = plateOffer(product);
  const visual = productVisual(product);
  const name = plateLabel(product.id, language, product);
  const price = offer.minPrice ? (language === 'ur' ? `${formatRs(offer.minPrice)} ${copy.sheet.from}` : `${copy.sheet.from} ${formatRs(offer.minPrice)}`) : '';
  return (
    <article className="ab-card" data-plate={product.id}>
      <button type="button" className="ab-card__plate" data-cutout={visual.cutout ? 'true' : 'false'} onClick={() => onOpen(product.id)} aria-label={price ? `${name}, ${price}` : name}>
        <img src={visual.src} alt="" loading="lazy" decoding="async" width={480} height={400} />
      </button>
      <h2 className="ab-card__name"><Link to={ap(`/product/${encodeURIComponent(product.id)}`)}>{name}</Link></h2>
      <div className="ab-card__meta">
        {price ? <bdi dir={language === 'ur' ? 'rtl' : 'ltr'}>{price}</bdi> : <span>{offer.mode === 'quote' ? copy.sheet.quote : copy.sheet.unavailable}</span>}
        <button type="button" className="ab-dish__plus" onClick={() => onOpen(product.id)} aria-label={`${copy.sheet.add}: ${name}`}><Plus size={18} strokeWidth={1.6} aria-hidden="true" /></button>
      </div>
    </article>
  );
}
