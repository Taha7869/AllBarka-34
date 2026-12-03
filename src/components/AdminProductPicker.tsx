import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Search, X } from 'lucide-react';
import type { Product } from '../types';
import { getProductImage } from '../data/products';

interface AdminProductPickerProps {
  /** Full catalogue the admin can choose from. */
  products: Product[];
  /** Selected product IDs, in display order. */
  value: string[];
  onChange: (ids: string[]) => void;
  /** Optional cap, e.g. 3 for a showcase tab. */
  max?: number;
  label: string;
  hint?: string;
  /** Optional ranking hint shown first in search results (e.g. deals for the gift game). */
  preferCategory?: string;
}

const lowestPrice = (product: Product): number | null => {
  const variantPrices = (product.variants || [])
    .filter(variant => variant.available !== false && Number.isFinite(variant.price) && variant.price > 0)
    .map(variant => variant.price);
  const mapPrices = Object.values(product.prices || {}).filter(price => Number.isFinite(price) && price > 0);
  const all = [...variantPrices, ...mapPrices];
  return all.length ? Math.min(...all) : null;
};

const isSellable = (product: Product) =>
  product.active !== false && (product as any).status !== 'archived' && (product as any).inStock !== false;

/**
 * Searchable product chooser for admin merchandising. Replaces comma-separated ID typing:
 * pick by name, see photo + price, reorder and remove. Unknown saved IDs stay visible so
 * the admin can clean them up instead of losing them silently.
 */
export default function AdminProductPicker({ products, value, onChange, max, label, hint, preferCategory }: AdminProductPickerProps) {
  const [query, setQuery] = useState('');
  const byId = useMemo(() => new Map(products.map(product => [product.id, product])), [products]);
  const full = typeof max === 'number' && value.length >= max;

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const chosen = new Set(value);
    return products
      .filter(product => !chosen.has(product.id))
      .filter(product => {
        if (!q) return true;
        return [product.id, product.name_en, product.name, product.name_ur, product.category]
          .filter(Boolean)
          .some(text => String(text).toLowerCase().includes(q));
      })
      .sort((a, b) => {
        const pa = preferCategory && (a.category === preferCategory || a.isBundle) ? 0 : 1;
        const pb = preferCategory && (b.category === preferCategory || b.isBundle) ? 0 : 1;
        if (pa !== pb) return pa - pb;
        const sa = isSellable(a) ? 0 : 1;
        const sb = isSellable(b) ? 0 : 1;
        if (sa !== sb) return sa - sb;
        return a.name_en.localeCompare(b.name_en);
      })
      .slice(0, 8);
  }, [products, value, query, preferCategory]);

  const move = (index: number, delta: number) => {
    const next = [...value];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold">{label}</span>
        <span className="text-[10px] text-[var(--color-text-secondary)]">
          {value.length}{typeof max === 'number' ? ` / ${max}` : ''} selected
        </span>
      </div>

      {value.length > 0 && (
        <ol className="space-y-1.5">
          {value.map((id, index) => {
            const product = byId.get(id);
            const price = product ? lowestPrice(product) : null;
            const warn = !product ? 'Not in catalogue' : !isSellable(product) ? 'Hidden: inactive or out of stock' : null;
            return (
              <li key={id} className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5">
                {product && getProductImage(product) ? (
                  <img src={getProductImage(product)} alt="" className="h-9 w-9 shrink-0 rounded-md object-cover" loading="lazy" />
                ) : (
                  <span className="h-9 w-9 shrink-0 rounded-md bg-[var(--color-base)]" aria-hidden="true" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold">{product?.name_en || id}</span>
                  <span className="block truncate text-[10px] text-[var(--color-text-secondary)]">
                    <span className="font-mono">{id}</span>
                    {price !== null && <> · from Rs. {price.toLocaleString('en-PK')}</>}
                    {warn && <span className="ml-1 font-semibold text-amber-700 dark:text-amber-400">· {warn}</span>}
                  </span>
                </span>
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move ${product?.name_en || id} up`} className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-[var(--color-base)] disabled:opacity-30">
                  <ArrowUp size={14} />
                </button>
                <button type="button" onClick={() => move(index, 1)} disabled={index === value.length - 1} aria-label={`Move ${product?.name_en || id} down`} className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-[var(--color-base)] disabled:opacity-30">
                  <ArrowDown size={14} />
                </button>
                <button type="button" onClick={() => onChange(value.filter(current => current !== id))} aria-label={`Remove ${product?.name_en || id}`} className="flex h-9 w-9 items-center justify-center rounded-md text-red-700 hover:bg-red-500/10 dark:text-red-400">
                  <X size={14} />
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {full ? (
        <p className="text-[11px] text-[var(--color-text-secondary)]">Limit reached. Remove a product to choose another.</p>
      ) : (
        <div className="rounded-lg border border-dashed border-[var(--color-border)] p-2">
          <label className="flex items-center gap-2 rounded-md bg-[var(--color-base)] px-2">
            <Search size={14} className="shrink-0 text-[var(--color-text-secondary)]" aria-hidden="true" />
            <span className="sr-only">Search products to add</span>
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search by name, ID or category…"
              className="min-h-9 w-full bg-transparent text-xs outline-none"
            />
          </label>
          <ul className="mt-1.5 max-h-56 space-y-1 overflow-y-auto">
            {results.map(product => {
              const price = lowestPrice(product);
              return (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange([...value, product.id]);
                      setQuery('');
                    }}
                    className="flex w-full items-center gap-2 rounded-md p-1.5 text-left hover:bg-[var(--color-base)]"
                  >
                    {getProductImage(product) ? (
                      <img src={getProductImage(product)} alt="" className="h-8 w-8 shrink-0 rounded object-cover" loading="lazy" />
                    ) : (
                      <span className="h-8 w-8 shrink-0 rounded bg-[var(--color-base)]" aria-hidden="true" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs">{product.name_en}</span>
                      <span className="block truncate text-[10px] text-[var(--color-text-secondary)]">
                        {product.category}
                        {price !== null && <> · from Rs. {price.toLocaleString('en-PK')}</>}
                        {!isSellable(product) && <span className="ml-1 text-amber-700 dark:text-amber-400">· hidden on store</span>}
                      </span>
                    </span>
                    <Plus size={14} className="shrink-0 text-[#c7982f]" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
            {results.length === 0 && <li className="p-2 text-[11px] text-[var(--color-text-secondary)]">No matching products.</li>}
          </ul>
        </div>
      )}
      {hint && <p className="text-[11px] text-[var(--color-text-secondary)]">{hint}</p>}
    </div>
  );
}
