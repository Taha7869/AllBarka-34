import React, { Suspense, lazy, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Gift, RotateCcw, ShoppingBag, Truck, X } from 'lucide-react';
import type { GiftBoxHandle } from './gift-box/GiftBox';
import { useStandaloneMode } from './StandaloneTabBar';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { useCart } from '../contexts/CartContext';
import { useConsent } from '../contexts/ConsentContext';
import { useCatalogProducts } from '../contexts/CatalogContext';
import { getProductImage } from '../data/productPhotoMap';
import { FREE_SHIPPING_THRESHOLD } from '../lib/pricing';
import { GIFT_GAME } from '../config/giftGame';
import { giftBoxCandidates, pickGiftBoxDeals, type GiftBoxPick } from '../lib/giftBox';

// three.js loads after a short delay (launcher) or on first open, never with the hero.
const GiftBox = lazy(() => import('./gift-box/GiftBox'));

const EMERALD = '#1E3A2B';
const GOLD = '#C7982F';
const rs = (value: number) => `Rs. ${value.toLocaleString('en-PK')}`;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.split(`{${key}}`).join(String(value)), text);

/**
 * Homepage "Try your luck": a small 3D gift box levitating at the side. Tapping it opens a
 * sheet: choose a budget, open the box, get deals from the live Deals collection and
 * bundles that fit, add them to the Bag. Display only; prices are the normal catalogue
 * prices and checkout is unchanged.
 */
export default function GiftLuckWidget() {
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const standalone = useStandaloneMode();
  const { needsPrompt, isPreferencesOpen } = useConsent();
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);

  const wide = useWideScreen();

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), GIFT_GAME.loadDelayMs);
    return () => window.clearTimeout(timer);
  }, []);

  // Smaller screens get the inline card in the gifting section instead (nothing floats over text).
  // The cookie notice owns the bottom-left corner until the visitor answers it.
  if (typeof document === 'undefined' || !ready || !wide || ((needsPrompt || isPreferencesOpen) && !open)) return null;


  return createPortal(
    <>
      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('giftGame.launcherLabel')}
        title={t('giftGame.title')}
        aria-haspopup="dialog"
        className={`gift-luck-launcher fixed left-1 z-30 h-20 w-20 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7982F] ${standalone ? 'bottom-[calc(5.25rem+env(safe-area-inset-bottom))]' : 'bottom-6'}`}
      >
        <span className="gift-luck-float pointer-events-none absolute inset-0 block text-[#C7982F]">
          <Suspense fallback={<LauncherFallback />}>
            <GiftBox theme={isDark ? 'dark' : 'light'} size={110} grow={1} boxColor={EMERALD} ribbonColor={GOLD} openOnClick={false}>
              {/* Shown only if WebGL is unavailable. */}
              <LauncherFallback />
            </GiftBox>
          </Suspense>
        </span>
      </button>
      {open && (
        <GiftLuckDialog
          onClose={() => {
            setOpen(false);
            requestAnimationFrame(() => launcherRef.current?.focus());
          }}
        />
      )}
    </>,
    document.body,
  );
}

/** Floating launcher only where the page has side margins wide enough to keep it off text. */
const WIDE_QUERY = '(min-width: 1360px)';
function useWideScreen() {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(WIDE_QUERY).matches);
  useEffect(() => {
    const query = window.matchMedia?.(WIDE_QUERY);
    if (!query) return undefined;
    const sync = () => setWide(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  return wide;
}

/**
 * Inline "Try your luck" card for the gifting section on phones, tablets and laptops
 * (hidden where the floating box is shown). The 3D box mounts only once the card is near view.
 */
export function GiftLuckInline() {
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const wide = useWideScreen();
  const [open, setOpen] = useState(false);
  const [near, setNear] = useState(false);
  const cardRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const element = cardRef.current;
    if (!element || near) return undefined;
    if (typeof IntersectionObserver === 'undefined') { setNear(true); return undefined; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setNear(true); observer.disconnect(); }
    }, { rootMargin: '300px 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, [near]);

  if (wide) return null;

  return (
    <>
      <button
        ref={cardRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="group mt-8 flex w-full items-center gap-4 overflow-hidden rounded-[18px] border border-[#C7982F]/45 bg-[#042821] p-3 pe-5 text-start text-[#FDFBF7] shadow-[0_18px_40px_-24px_rgba(4,40,33,0.8)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7982F]"
      >
        <span className="gift-luck-float relative block h-24 w-24 shrink-0 text-[#C7982F]">
          {near ? (
            <Suspense fallback={<LauncherFallback />}>
              <GiftBox theme={isDark ? 'dark' : 'light'} size={100} grow={1} boxColor={EMERALD} ribbonColor={GOLD} openOnClick={false}>
                <LauncherFallback />
              </GiftBox>
            </Suspense>
          ) : <LauncherFallback />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-bold uppercase tracking-[0.24em] text-[#E4C783]">AllBarka</span>
          <span dir="auto" className="mt-1 block font-serif text-xl">{t('giftGame.title')}</span>
          <span dir="auto" className="mt-1 block text-[13px] leading-snug text-[#F2ECE2]/80">{t('giftGame.subtitle')}</span>
        </span>
      </button>
      {open && <GiftLuckDialog onClose={() => { setOpen(false); requestAnimationFrame(() => cardRef.current?.focus()); }} />}
    </>
  );
}

function LauncherFallback() {
  return (
    <span className="absolute inset-0 flex items-center justify-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1E3A2B] text-[#C7982F] shadow-[0_10px_24px_-10px_rgba(4,40,33,0.7)]">
        <Gift size={28} strokeWidth={1.6} aria-hidden="true" />
      </span>
    </span>
  );
}

function GiftLuckDialog({ onClose }: { onClose: () => void }) {
  const { t, language } = useLanguage();
  const { isDark } = useTheme();
  const { addToCart, subtotal } = useCart();
  const products = useCatalogProducts();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<GiftBoxHandle>(null);

  const [budget, setBudget] = useState<number | null>(null);
  const [picks, setPicks] = useState<GiftBoxPick[] | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [added, setAdded] = useState<Set<string>>(new Set());

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'Tab' && panelRef.current) {
        const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), [href]'));
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const choose = (value: number) => {
    setBudget(value);
    setRevealed(false);
    setAdded(new Set());
    setPicks(pickGiftBoxDeals(giftBoxCandidates(products, value), GIFT_GAME.picksPerOpen));
  };

  const wrapAgain = () => {
    boxRef.current?.reset();
    setBudget(null);
    setPicks(null);
    setRevealed(false);
    setAdded(new Set());
  };

  const addPick = (pick: GiftBoxPick) => {
    const product = products.find(item => item.id === pick.productId);
    if (!product) return;
    addToCart(product, pick.variantLabel, 1, undefined, { openCart: false });
    setAdded(prev => new Set(prev).add(pick.productId));
  };

  const pickName = (pick: GiftBoxPick) => (language === 'ur' && pick.name_ur) || (language === 'ar' && pick.name_ar) || pick.name_en;
  const list = picks || [];
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  const reveal = (
    <div className="flex h-full w-full flex-col overflow-y-auto px-1 py-2 text-start" aria-live="polite">
      <div className="my-auto flex flex-col gap-2">
        {list.map(pick => {
          const isAdded = added.has(pick.productId);
          return (
            <div key={pick.productId} className="flex items-center gap-3 rounded-2xl border border-[#C7982F]/30 bg-[var(--color-surface,#FFFCF7)] p-2.5">
              <img src={getProductImage({ id: pick.productId, image: pick.image, imageName: pick.imageName })} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" loading="lazy" />
              <div className="min-w-0 flex-1">
                <p dir="auto" className="truncate font-serif text-[15px] text-[var(--color-text-primary,#29231D)]">{pickName(pick)}</p>
                <p className="text-[11px] text-[var(--color-text-secondary,#5B5147)]"><bdi>{pick.variantLabel}</bdi></p>
                <p className="mt-0.5 text-sm font-semibold text-[var(--color-text-primary,#29231D)]">{rs(pick.price)}</p>
              </div>
              <button
                type="button"
                onClick={() => addPick(pick)}
                disabled={isAdded}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-[#1E3A2B] px-3.5 text-xs font-semibold text-[#FDFBF7] transition-colors hover:bg-[#042821] disabled:bg-[#1E3A2B]/60 dark:bg-[#C7982F] dark:text-[#042821]"
              >
                {isAdded ? <Check size={14} aria-hidden="true" /> : <ShoppingBag size={14} aria-hidden="true" />}
                {isAdded ? t('giftGame.added') : t('giftGame.addToBag')}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] border border-[#C7982F]/30 bg-[var(--color-base,#F6F1EA)] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-[var(--color-text-primary,#29231D)] shadow-2xl sm:max-w-lg sm:rounded-[28px] sm:p-6"
      >
        <button type="button" onClick={onClose} aria-label={t('giftGame.close')} className="absolute end-3 top-3 flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10">
          <X size={18} aria-hidden="true" />
        </button>

        <span className="block text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--color-accent-text,#806326)]">AllBarka</span>
        <h2 id={titleId} dir="auto" className="mt-1 pe-10 font-serif text-2xl">{t('giftGame.title')}</h2>
        <p dir="auto" className="mt-1 text-sm text-[var(--color-text-secondary,#5B5147)]">{t('giftGame.subtitle')}</p>

        <fieldset className="mt-4">
          <legend className="mb-2 text-xs font-semibold">{t('giftGame.budgetLabel')}</legend>
          <div className="flex flex-wrap gap-2">
            {GIFT_GAME.budgets.map(value => (
              <button
                key={value}
                type="button"
                aria-pressed={budget === value}
                onClick={() => choose(value)}
                className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${budget === value ? 'border-[#1E3A2B] bg-[#1E3A2B] text-[#FDFBF7] dark:border-[#C7982F] dark:bg-[#C7982F] dark:text-[#042821]' : 'border-[#C7982F]/50 hover:bg-[#C7982F]/10'}`}
              >
                <span className="text-[11px] font-normal opacity-80">{t('giftGame.upTo')} </span>{rs(value)}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="relative mt-3 h-[340px] text-[#C7982F]">
          {!budget && (
            <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
              <Gift size={88} strokeWidth={1} className="text-[#C7982F]/50" />
            </div>
          )}
          {picks && !list.length && <p dir="auto" className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm">{t('giftGame.empty')}</p>}
          {list.length > 0 && (
            <Suspense fallback={null}>
              <GiftBox
                key={`${budget}-${list.map(pick => pick.productId).join(',')}`}
                ref={boxRef}
                theme={isDark ? 'dark' : 'light'}
                size={230}
                grow={1.6}
                boxColor={EMERALD}
                ribbonColor={GOLD}
                label={t('giftGame.boxLabel')}
                onReveal={() => setRevealed(true)}
              >
                {reveal}
              </GiftBox>
            </Suspense>
          )}
        </div>

        {list.length > 0 && !revealed && (
          <p dir="auto" className="text-center text-xs font-medium uppercase tracking-[0.25em] text-[var(--color-text-secondary,#5B5147)]">{t('giftGame.tapToOpen')}</p>
        )}

        {revealed && (
          <div className="mt-2 space-y-3">
            <p dir="auto" className="text-center text-[11px] text-[var(--color-text-secondary,#5B5147)]">{t('giftGame.priceNote')}</p>
            {list.length > 1 && (
              <button
                type="button"
                onClick={() => list.forEach(pick => { if (!added.has(pick.productId)) addPick(pick); })}
                disabled={list.every(pick => added.has(pick.productId))}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-[#1E3A2B] text-sm font-semibold hover:bg-[#1E3A2B]/5 disabled:opacity-50 dark:border-[#C7982F]"
              >
                <ShoppingBag size={15} aria-hidden="true" /> {t('giftGame.addAll')}
              </button>
            )}
            <p dir="auto" className="flex items-center justify-center gap-2 rounded-2xl bg-[#1E3A2B]/5 px-3 py-2.5 text-center text-xs dark:bg-white/5">
              <Truck size={15} className="shrink-0 text-[var(--color-accent-text,#806326)]" aria-hidden="true" />
              {remaining > 0 ? fill(t('giftGame.freeDelivery'), { amount: remaining.toLocaleString('en-PK') }) : t('giftGame.freeDeliveryDone')}
            </p>
            <button type="button" onClick={wrapAgain} className="mx-auto flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-[var(--color-text-secondary,#5B5147)] hover:text-[var(--color-text-primary,#29231D)]">
              <RotateCcw size={15} aria-hidden="true" /> {t('giftGame.again')}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
