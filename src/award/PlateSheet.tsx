import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useCatalogProducts } from '../contexts/CatalogContext';
import { PRODUCTS } from '../data/products';
import { acquireScrollLock } from '../utils/scrollLock';
import { awardCopy } from './awardCopy';
import { formatRs, plateLabel, plateOffer, productVisual } from './plates';
import PurchasePanel from './PurchasePanel';
import { ap } from './paths';

interface PlateSheetProps {
  id: string;
  onClose: () => void;
  onAdd: (productId: string, portion: string, quantity: number) => void;
  onOpenBag: () => void;
}

/** One plate, opened: weight, quantity and add-to-bag without leaving the table. Prices come from the live catalogue. */
export default function PlateSheet({ id, onClose, onAdd, onOpenBag }: PlateSheetProps) {
  const { language } = useLanguage();
  const all = awardCopy(language);
  const copy = all.sheet;
  const catalog = useCatalogProducts();
  const product = useMemo(() => catalog.find(p => p.id === id) || PRODUCTS.find(p => p.id === id), [catalog, id]);
  const offer = useMemo(() => plateOffer(product), [product]);
  const visual = productVisual(product, id);
  const [added, setAdded] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = `ab-sheet-title-${id}`;
  const pdp = ap(`/product/${encodeURIComponent(id)}`);

  useEffect(() => {
    const returnTo = document.activeElement as HTMLElement | null;
    const release = acquireScrollLock();
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { release(); document.removeEventListener('keydown', onKey); returnTo?.focus?.(); };
  }, [onClose]);

  return (
    <>
      <div className="ab-scrim" onClick={onClose} aria-hidden="true" />
      <section className="ab-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} data-testid="award-plate-sheet">
        <div className="ab-sheet__grab" aria-hidden="true" />
        <button ref={closeRef} type="button" className="ab-sheet__close" onClick={onClose} aria-label={copy.close}><X size={18} aria-hidden="true" /></button>
        <div className="ab-sheet__media" data-cutout={visual.cutout ? 'true' : 'false'}><img src={visual.src} alt="" /></div>
        <p className="ab-sheet__kicker">AllBarka</p>
        <h2 id={titleId} className="ab-sheet__title">{plateLabel(id, language, product)}</h2>

        {offer.mode === 'add' ? (
          <>
            <PurchasePanel id={id} offer={offer} onAdd={onAdd} onAdded={() => setAdded(true)} idPrefix={titleId} />
            <div className="ab-sheet__row" style={{ marginTop: 6 }}>
              <Link className="ab-link" to={pdp} onClick={onClose}>{copy.details}</Link>
              {added && <button type="button" className="ab-link" onClick={() => { onClose(); onOpenBag(); }}>{all.nav.bag}</button>}
            </div>
          </>
        ) : (
          <>
            {offer.minPrice > 0 && <p className="ab-sheet__label">{copy.from} <bdi dir="ltr">{formatRs(offer.minPrice)}</bdi></p>}
            {offer.mode === 'unavailable'
              ? <p className="ab-sheet__note">{copy.unavailable}</p>
              : <Link className="ab-btn ab-sheet__cta" to={pdp} onClick={onClose}>{offer.mode === 'quote' ? copy.quote : copy.options}</Link>}
          </>
        )}
        <p className="ab-sheet__note">{copy.delivery}</p>
      </section>
    </>
  );
}
