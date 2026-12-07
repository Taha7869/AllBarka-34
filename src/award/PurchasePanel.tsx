import React, { useEffect, useState } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { awardCopy } from './awardCopy';
import { formatRs, type PlateOffer } from './plates';

interface PurchasePanelProps {
  id: string;
  offer: PlateOffer;
  onAdd: (productId: string, portion: string, quantity: number) => void;
  /** Called after a successful add, e.g. to offer "View bag". */
  onAdded?: () => void;
  idPrefix: string;
}

/** Weight, quantity and add-to-bag for simple products. Price = catalogue price × quantity (the server re-prices at checkout, R05). */
export default function PurchasePanel({ id, offer, onAdd, onAdded, idPrefix }: PurchasePanelProps) {
  const { language } = useLanguage();
  const copy = awardCopy(language).sheet;
  const [portion, setPortion] = useState(offer.defaultPortion);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => { setPortion(offer.defaultPortion); setQuantity(1); setAdded(false); }, [offer.defaultPortion, id]);
  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 1800);
    return () => window.clearTimeout(timer);
  }, [added]);

  const price = offer.portions.find(p => p.label === portion)?.price || 0;
  return (
    <div className="ab-purchase">
      <p className="ab-sheet__label" id={`${idPrefix}-w`}>{copy.weight}</p>
      <div className="ab-chips" role="radiogroup" aria-labelledby={`${idPrefix}-w`}>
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
        onClick={() => { onAdd(id, portion, quantity); setAdded(true); onAdded?.(); }}
      >
        {added ? <><Check size={16} aria-hidden="true" />{copy.added}</> : `${copy.add} · ${formatRs(price * quantity)}`}
      </button>
    </div>
  );
}
