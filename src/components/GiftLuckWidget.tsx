import React, { Suspense, lazy, useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Gift, Loader2, RotateCcw, ShoppingBag, Truck, X } from 'lucide-react';
import type { GiftBoxHandle } from './gift-box/GiftBox';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useCatalogProducts } from '../contexts/CatalogContext';
import { useMerchandisingSettings } from '../contexts/MerchandisingContext';
import { DEFAULT_GIFT_GAME } from '../config/merchandising';
import { getProductImage } from '../data/products';
import { FREE_SHIPPING_THRESHOLD } from '../lib/pricing';
import type { GiftBoxPick } from '../lib/giftBox';
import { eligibleGiftBoxPassId, openGiftBox, readGiftBoxPass, saveGiftBoxPass, type GiftBoxOpenResult } from '../lib/giftBoxClient';

// three.js loads only when a customer actually opens the game.
const GiftBox = lazy(() => import('./gift-box/GiftBox'));

const EMERALD = '#1E3A2B';
const GOLD = '#C7982F';
const rs = (value: number) => `Rs. ${value.toLocaleString('en-PK')}`;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{${key}}`, String(value)), text);

/**
 * "Try your luck": a small gift launcher at the side of the page. The customer picks a
 * budget, opens a 3D box and gets deals that fit it, plus upsell offers. All deal choice and
 * any box discount come from the server (admin → Store Merchandising → Gift Box Game).
 */
export default function GiftLuckWidget() {
  const { t } = useLanguage();
  const { totalItemCount } = useCart();
  const settings = useMerchandisingSettings();
  const game = settings.giftGame || DEFAULT_GIFT_GAME;
  const [open, setOpen] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);

  if (!game.enabled || !game.budgets.length) return null;

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('giftGame.launcherLabel')}
        aria-haspopup="dialog"
        className={`gift-luck-launcher fixed left-4 z-30 flex min-h-12 items-center gap-2 rounded-full border border-[#C7982F]/50 bg-[#1E3A2B] py-2 ps-2 pe-4 text-[#FDFBF7] shadow-[0_10px_30px_-12px_rgba(4,40,33,0.7)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7982F] sm:left-6 sm:bottom-6 ${totalItemCount > 0 ? 'bottom-24' : 'bottom-5'}`}
      >
        <span className="gift-luck-icon flex h-9 w-9 items-center justify-center rounded-full bg-[#C7982F] text-[#042821]">
          <Gift size={19} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <span dir="auto" className="text-sm font-semibold">{t('giftGame.launcher')}</span>
      </button>
      {open && (
        <GiftLuckDialog
          onClose={() => {
            setOpen(false);
            requestAnimationFrame(() => launcherRef.current?.focus());
          }}
        />
      )}
    </>
  );
}

function GiftLuckDialog({ onClose }: { onClose: () => void }) {
  const { t, language } = useLanguage();
  const { isDark } = useTheme();
  const { currentUser } = useAuth();
  const { addToCart, cartItems, subtotal } = useCart();
  const products = useCatalogProducts();
  const settings = useMerchandisingSettings();
  const game = settings.giftGame || DEFAULT_GIFT_GAME;
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<GiftBoxHandle>(null);
  const requestRef = useRef<AbortController | null>(null);

  const [budget, setBudget] = useState<number | null>(null);
  const [result, setResult] = useState<GiftBoxOpenResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  const seasonalTitle = (language === 'ur' ? game.title_ur : language === 'ar' ? game.title_ar : game.title_en) || game.title_en;
  const existingPassInBag = eligibleGiftBoxPassId(cartItems, {}, readGiftBoxPass()) !== null;

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.querySelector<HTMLElement>('button, [href]')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'Tab' && panelRef.current) {
        const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input, [tabindex]:not([tabindex="-1"])'));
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
      requestRef.current?.abort();
    };
  }, [onClose]);

  const choose = useCallback(async (value: number) => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setBudget(value);
    setResult(null);
    setError(null);
    setRevealed(false);
    setAdded(new Set());
    setLoading(true);
    try {
      const authToken = currentUser ? await currentUser.getIdToken().catch(() => null) : null;
      const next = await openGiftBox({ budget: value, authToken, products, game, signal: controller.signal });
      if (controller.signal.aborted) return;
      if (next.pass) saveGiftBoxPass(next.pass);
      setResult(next);
    } catch (caught: any) {
      if (caught?.name !== 'AbortError') setError(t('giftGame.error'));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [currentUser, products, game, t]);

  const wrapAgain = () => {
    boxRef.current?.reset();
    setBudget(null);
    setResult(null);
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
  const picks = result?.picks || [];
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const voucher = result?.upsell?.voucher || null;
  const passTime = result?.pass ? new Date(result.pass.expiresAtMs).toLocaleString(language === 'en' ? 'en-PK' : language, { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : '';

  const reveal = (
    <div className="flex h-full w-full flex-col overflow-y-auto px-1 py-2 text-start" aria-live="polite">
      <div className="my-auto flex flex-col gap-2">
      {picks.map(pick => {
        const isAdded = added.has(pick.productId);
        return (
          <div key={pick.productId} className="flex items-center gap-3 rounded-2xl border border-[#C7982F]/30 bg-[#FFFCF7] p-2.5 dark:bg-[#0B2A22]">
            <img src={getProductImage({ id: pick.productId, image: pick.image, imageName: pick.imageName })} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" loading="lazy" />
            <div className="min-w-0 flex-1">
              <p dir="auto" className="truncate font-serif text-[15px] text-[#29231D] dark:text-[#FDFBF7]">{pickName(pick)}</p>
              <p className="text-[11px] text-[#5B5147] dark:text-[#D9D2C5]"><bdi>{pick.variantLabel}</bdi></p>
              <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-sm">
                {typeof pick.boxPrice === 'number' ? (
                  <>
                    <span className="font-semibold text-[#806326] dark:text-[#E4C783]">{rs(pick.boxPrice)}</span>
                    <s className="text-xs text-[#5B5147] dark:text-[#B8AE9F]">{rs(pick.compareAtPrice || pick.price)}</s>
                  </>
                ) : (
                  <>
                    <span className="font-semibold text-[#29231D] dark:text-[#FDFBF7]">{rs(pick.price)}</span>
                    {pick.compareAtPrice && <s className="text-xs text-[#5B5147] dark:text-[#B8AE9F]">{rs(pick.compareAtPrice)}</s>}
                  </>
                )}
              </p>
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
        className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] border border-[#C7982F]/30 bg-[#F6F1EA] p-5 text-[#29231D] shadow-2xl sm:max-w-lg sm:rounded-[28px] sm:p-6 dark:bg-[#0E1F19] dark:text-[#FDFBF7]"
      >
        <button type="button" onClick={onClose} aria-label={t('giftGame.close')} className="absolute end-3 top-3 flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10">
          <X size={18} aria-hidden="true" />
        </button>

        <span dir="auto" className="block text-[10px] font-bold uppercase tracking-[0.3em] text-[#806326] dark:text-[#E4C783]">AllBarka</span>
        <h2 id={titleId} dir="auto" className="mt-1 pe-10 font-serif text-2xl">{seasonalTitle || t('giftGame.title')}</h2>
        <p dir="auto" className="mt-1 text-sm text-[#5B5147] dark:text-[#D9D2C5]">{t('giftGame.subtitle')}</p>

        <fieldset className="mt-4">
          <legend className="mb-2 text-xs font-semibold">{t('giftGame.budgetLabel')}</legend>
          <div className="flex flex-wrap gap-2">
            {game.budgets.map(value => (
              <button
                key={value}
                type="button"
                aria-pressed={budget === value}
                disabled={loading}
                onClick={() => { boxRef.current?.reset(); void choose(value); }}
                className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${budget === value ? 'border-[#1E3A2B] bg-[#1E3A2B] text-[#FDFBF7] dark:border-[#C7982F] dark:bg-[#C7982F] dark:text-[#042821]' : 'border-[#C7982F]/50 hover:bg-[#C7982F]/10'}`}
              >
                <span className="text-[11px] font-normal opacity-80">{t('giftGame.upTo')} </span>{rs(value)}
              </button>
            ))}
          </div>
          {existingPassInBag && !result && <p dir="auto" className="mt-2 text-[11px] text-[#5B5147] dark:text-[#D9D2C5]">{t('giftGame.replaceNote')}</p>}
        </fieldset>

        <div className="relative mt-3 h-[340px] text-[#C7982F]">
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-[#5B5147] dark:text-[#D9D2C5]">
              <Loader2 size={22} className="animate-spin" aria-hidden="true" />
              <span dir="auto">{t('giftGame.loading')}</span>
            </div>
          )}
          {error && <p role="alert" dir="auto" className="absolute inset-0 flex items-center justify-center text-center text-sm">{error}</p>}
          {result && !picks.length && <p dir="auto" className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm">{t('giftGame.empty')}</p>}
          {!budget && !loading && (
            <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
              <Gift size={88} strokeWidth={1} className="text-[#C7982F]/50" />
            </div>
          )}
          {result && picks.length > 0 && (
            <Suspense fallback={null}>
              <GiftBox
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

        {result && picks.length > 0 && !revealed && (
          <p dir="auto" className="text-center text-xs font-medium uppercase tracking-[0.25em] text-[#5B5147] dark:text-[#D9D2C5]">{t('giftGame.tapToOpen')}</p>
        )}

        {revealed && result && (
          <div className="mt-2 space-y-3">
            <p dir="auto" className="text-center text-[11px] text-[#5B5147] dark:text-[#D9D2C5]">
              {result.pass ? fill(t('giftGame.boxPriceNote'), { percent: result.pass.percent, time: passTime }) : t('giftGame.priceNote')}
            </p>

            {result.upsell?.bundleButton && picks.length > 1 && (
              <button
                type="button"
                onClick={() => picks.forEach(pick => { if (!added.has(pick.productId)) addPick(pick); })}
                disabled={picks.every(pick => added.has(pick.productId))}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-[#1E3A2B] text-sm font-semibold hover:bg-[#1E3A2B]/5 disabled:opacity-50 dark:border-[#C7982F]"
              >
                <ShoppingBag size={15} aria-hidden="true" /> {t('giftGame.addAll')}
              </button>
            )}

            {result.upsell?.freeDeliveryNudge && (
              <p dir="auto" className="flex items-center justify-center gap-2 rounded-2xl bg-[#1E3A2B]/5 px-3 py-2.5 text-center text-xs dark:bg-white/5">
                <Truck size={15} className="shrink-0 text-[#806326] dark:text-[#E4C783]" aria-hidden="true" />
                {remaining > 0 ? fill(t('giftGame.freeDelivery'), { amount: remaining.toLocaleString('en-PK') }) : t('giftGame.freeDeliveryDone')}
              </p>
            )}

            {voucher && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-[#C7982F] px-3 py-2">
                <p dir="auto" className="text-xs">
                  <span className="block text-[10px] uppercase tracking-[0.2em] text-[#806326] dark:text-[#E4C783]">{t('giftGame.voucher')}</span>
                  <span className="font-mono text-base font-semibold">{voucher.code}</span>
                  {voucher.minOrder ? <span className="ms-1 text-[11px] opacity-80">{fill(t('giftGame.voucherMin'), { min: voucher.minOrder.toLocaleString('en-PK') })}</span> : null}
                </p>
                <button
                  type="button"
                  onClick={() => { void navigator.clipboard?.writeText(voucher.code).then(() => setCopied(true)).catch(() => {}); }}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold hover:bg-[#C7982F]/10"
                >
                  {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {copied ? t('giftGame.copied') : t('giftGame.copy')}
                </button>
              </div>
            )}

            <button type="button" onClick={wrapAgain} className="mx-auto flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-[#5B5147] hover:text-[#29231D] dark:text-[#D9D2C5] dark:hover:text-[#FDFBF7]">
              <RotateCcw size={15} aria-hidden="true" /> {t('giftGame.again')}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
