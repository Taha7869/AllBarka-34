import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Minus, Plus, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useCatalogProducts } from '../contexts/CatalogContext';
import { PRODUCTS } from '../data/products';
import { acquireScrollLock } from '../utils/scrollLock';
import { awardCopy } from './awardCopy';
import { formatRs, plateImage, plateLabel, plateOffer } from './plates';

interface PlateSheetProps {
  id: string;
  onClose: () => void;
  onAdd: (productId: string, portion: string, quantity: number) => void;
  onOpenBag: () => void;
}

/** One plate, opened: weight, quantity and add-to-bag without leaving the table. Prices come from the live catalogue. */
export default function PlateSheet({ id, onClose, onAdd, onOpenBag }: PlateSheetProps) {
  const { language } = useLanguage();
  const copy = awardCopy(language).sheet;
  const catalog = useCatalogProducts();
  const product = useMemo(() => catalog.find(p => p.id === id) || PRODUCTS.find(p => p.id === id), [catalog, id]);
  const offer = useMemo(() => plateOffer(product), [product]);
  const [portion, setPortion] = useState(offer.defaultPortion);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const titleId = `ab-sheet-title-${id}`;

  useEffect(() => { setPortion(offer.defaultPortion); setQuantity(1); setAdded(false); }, [offer.defaultPortion, id]);

  useEffect(() => {
    returnFocus.current = document.activeElement as HTMLElement | null;
    const release = acquireScrollLock();
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { release(); document.removeEventListener('keydown', onKey); returnFocus.current?.focus?.(); };
  }, [onClose]);

  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 1800);
    return () => window.clearTimeout(timer);
  }, [added]);

  const name = plateLabel(id, language, product);
  const price = offer.portions.find(p => p.label === portion)?.price || 0;
  const pdp = `/product/${encodeURIComponent(id)}`;

  return (
    <>
      <div className="ab-scrim" onClick={onClose} aria-hidden="true" />
      <section className="ab-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} data-testid="award-plate-sheet">
        <div className="ab-sheet__grab" aria-hidden="true" />
        <button ref={closeRef} type="button" className="ab-sheet__close" onClick={onClose} aria-label={copy.close}><X size={18} aria-hidden="true" /></button>
        <div className="ab-sheet__media"><img src={plateImage(id)} alt="" /></div>
        <p className="ab-sheet__kicker">AllBarka</p>
        <h2 id={titleId} className="ab-sheet__title">{name}</h2>

        {offer.mode === 'add' && (
          <>
            <p className="ab-sheet__label" id={`${titleId}-w`}>{copy.weight}</p>
            <div className="ab-chips" role="radiogroup" aria-labelledby={`${titleId}-w`}>
              {offer.portions.map(p => (
                <button key={p.label} type="button" role="radio" aria-checked={p.label === portion} className="ab-chip" onClick={() => setPortion(p.label)}>
                  {p.label}
                </button>
              ))}
            </div>
            <div className="ab-sheet__row">
              <bdi className="ab-sheet__price" dir="ltr">{formatRs(price * quantity)}</bdi>
              <div className="ab-stepper" role="group" aria-label={copy.quantity}>
                <button type="button" aria-label={copy.less} onClick={() => setQuantity(q => Math.max(1, q - 1))} disabled={quantity <= 1}><Minus size={16} aria-hidden="true" /></button>
                <output aria-live="polite">{quantity}</output>
                <button type="button" aria-label={copy.more} onClick={() => setQuantity(q => Math.min(20, q + 1))}><Plus size={16} aria-hidden="true" /></button>
              </div>
            </div>
            <button
              type="button"
              className="ab-btn ab-sheet__cta"
              data-done={added ? 'true' : 'false'}
              disabled={!price}
              onClick={() => { onAdd(id, portion, quantity); setAdded(true); }}
            >
              {added ? <><Check size={16} aria-hidden="true" />{copy.added}</> : `${copy.add} · ${formatRs(price * quantity)}`}
            </button>
            <div className="ab-sheet__row" style={{ marginTop: 6 }}>
              <Link className="ab-link" to={pdp} onClick={onClose}>{copy.details}</Link>
              {added && <button type="button" className="ab-link" onClick={() => { onClose(); onOpenBag(); }}>{awardCopy(language).nav.bag}</button>}
            </div>
          </>
        )}

        {offer.mode !== 'add' && (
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
