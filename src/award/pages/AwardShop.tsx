import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import SEO from '../../components/SEO';
import { useCatalogHiddenTaxonomy, useCatalogProducts, useCatalogTaxonomy } from '../../contexts/CatalogContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useCatalogFilterLanguage } from '../../hooks/useCatalogFilterLanguage';
import { CUSTOMER_FACING_CATEGORIES, getCategoryMeta, resolveCategorySlug } from '../../config/categories';
import { searchCatalog } from '../../lib/catalogDiscovery';
import { PRODUCTS } from '../../data/products';
import type { Product } from '../../types';
import { awardCopy } from '../awardCopy';
import { useAwardContext } from '../AwardLayout';
import PlateCard from '../PlateCard';
import { ap } from '../paths';

// Same aliases as the live shop's chips (CategoryPLP): catalogue 'nuts' shows under Dry Fruits, etc.
const CHIP_ALIAS: Record<string, string> = { nuts: 'dry-fruits', 'snacks-seeds': 'seeds-snacks', combos: 'gift-boxes' };
const chipOf = (slug: string) => { const c = resolveCategorySlug(slug) || slug; return CHIP_ALIAS[c] || c; };
const categoryOf = (product: Product) => chipOf(product.category || '');

/** The pantry: every live product as a plate, with category chips and search. Full filters stay on the live shop. */
export default function AwardShop() {
  const { category: param } = useParams<{ category?: string }>();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { t } = useCatalogFilterLanguage();
  const copy = awardCopy(language);
  const { openPlate } = useAwardContext() || ({} as ReturnType<typeof useAwardContext>);
  const catalog = useCatalogProducts();
  const taxonomy = useCatalogTaxonomy();
  const hidden = useCatalogHiddenTaxonomy();
  const [draft, setDraft] = useState(params.get('q') || '');
  const query = params.get('q') || '';
  const active = param ? chipOf(param) : 'all';

  const visible = useMemo(() => (catalog.length ? catalog : PRODUCTS).filter(p => p.active !== false), [catalog]);
  const chips = useMemo(
    () => ['all', ...CUSTOMER_FACING_CATEGORIES.filter(id => !hidden.includes(id) && visible.some(p => categoryOf(p) === id))],
    [hidden, visible],
  );
  const list = useMemo(() => {
    const base = query ? searchCatalog(visible, query) : visible;
    return active === 'all' ? base : base.filter(p => categoryOf(p) === active);
  }, [visible, query, active]);

  const label = (id: string) => {
    if (id === 'all') return copy.shop.all;
    const entry = taxonomy.find(item => item.id === id && item.type !== 'occasion') as unknown as (Record<string, string> & { id: string }) | undefined;
    return entry?.[`name_${language}`] || t(`shop.${id}`, entry?.name_en || getCategoryMeta(id).name);
  };
  const liveShop = active === 'all' ? '/shop' : `/shop/${active}`;

  return (
    <div className="ab-shop ab-tone-cream" data-testid="award-shop">
      <SEO title="AllBarka preview: pantry" description="Private preview of the next AllBarka storefront." canonicalPath={ap('/shop')} noindex={true} />
      <header className="ab-shop__head">
        <p className="ab-eyebrow">{copy.shop.eyebrow}</p>
        <h1 className="ab-display ab-shop__title">{active === 'all' ? copy.shop.title : label(active)}</h1>
        <p className="ab-shop__sub">{copy.shop.sub}</p>
        <form
          className="ab-search"
          role="search"
          onSubmit={event => { event.preventDefault(); const next = new URLSearchParams(params); if (draft.trim()) next.set('q', draft.trim()); else next.delete('q'); setParams(next); }}
        >
          <label htmlFor="ab-search-q" className="ab-sr">{copy.shop.search}</label>
          <Search size={18} aria-hidden="true" />
          <input id="ab-search-q" type="search" value={draft} onChange={event => setDraft(event.target.value)} placeholder={copy.shop.search} enterKeyHint="search" autoComplete="off" />
        </form>
        <nav className="ab-cats" aria-label={t('category', 'Category')}>
          {chips.map(id => (
            <button
              key={id}
              type="button"
              className="ab-chip"
              aria-current={active === id ? 'page' : undefined}
              data-active={active === id ? 'true' : 'false'}
              onClick={() => navigate({ pathname: id === 'all' ? ap('/shop') : ap(`/shop/${id}`), search: query ? `?q=${encodeURIComponent(query)}` : '' })}
            >
              {label(id)}
            </button>
          ))}
        </nav>
      </header>
      <p className="ab-shop__count" aria-live="polite">
        <span>{list.length} {copy.shop.results}</span>
        <Link className="ab-link" to={query ? `${liveShop}?search=${encodeURIComponent(query)}` : liveShop}>{copy.shop.filters}</Link>
      </p>
      {list.length ? (
        <div className="ab-grid">
          {list.map(product => <PlateCard key={product.id} product={product} onOpen={id => openPlate?.(id)} />)}
        </div>
      ) : (
        <p className="ab-shop__empty">{copy.shop.empty}</p>
      )}
    </div>
  );
}
