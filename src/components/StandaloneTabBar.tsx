import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Store, Gift, ShoppingBag } from 'lucide-react';
import { AllBarkaCrestVector } from './AllBarkaLogo';
import { openConcierge } from '../lib/conciergeEvent';
import { useLanguage, type LanguageCode } from '../contexts/LanguageContext';
import { useCart } from '../contexts/CartContext';
import { isStandaloneDisplayMode } from '../lib/pwa';

interface TabLabels {
  navAria: string;
  home: string;
  shop: string;
  gifting: string;
  bag: string;
  barkat: string;
  barkatAria: string;
}

const LABELS: Record<LanguageCode, TabLabels> = {
  en: {
    navAria: 'App navigation',
    home: 'Home',
    shop: 'Shop',
    gifting: 'Gifting',
    bag: 'Bag',
    barkat: 'Barkat',
    barkatAria: 'Ask Barkat, the AllBarka assistant',
  },
  ur: {
    navAria: 'ایپ نیویگیشن',
    home: 'ہوم',
    shop: 'شاپ',
    gifting: 'تحائف',
    bag: 'بیگ',
    barkat: 'برکت',
    barkatAria: 'برکت سے پوچھیں، البرکہ اسسٹنٹ',
  },
  ar: {
    navAria: 'تنقل التطبيق',
    home: 'الرئيسية',
    shop: 'المتجر',
    gifting: 'الهدايا',
    bag: 'السلة',
    barkat: 'بركة',
    barkatAria: 'اسأل بركة، مساعد البركة',
  },
};

export function useStandaloneMode(override?: boolean): boolean {
  const [standalone, setStandalone] = useState<boolean>(() =>
    override !== undefined ? override : isStandaloneDisplayMode()
  );

  useEffect(() => {
    if (override !== undefined) {
      setStandalone(override);
      return;
    }
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(display-mode: standalone)');
    const sync = () => setStandalone(isStandaloneDisplayMode());
    sync();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }
    return undefined;
  }, [override]);

  return standalone;
}

export interface StandaloneTabBarProps {
  visible?: boolean;
  /** Kept for callers; the account entry now lives in the menu (the centre tab is Barkat). */
  onOpenAccount?: () => void;
  forceStandalone?: boolean;
  /** RootLayout passes true on phone/tablet widths so the bar also appears in the browser, not only the installed app. */
  mobileWeb?: boolean;
}

/**
 * Native-like bottom tab bar: Home, Shop, Barkat (assistant, raised crest in the centre), Gifting and Bag.
 * Shown in the installed app and, on phones/tablets, in the browser too (RootLayout hides it on product pages,
 * cart and checkout, where the buy bar or checkout owns the bottom of the screen).
 * Coordinates with RootLayout so StickyCartBottomBar hides and BackToTop shifts cleanly above it.
 */
export default function StandaloneTabBar({
  visible = true,
  forceStandalone,
  mobileWeb = false,
}: StandaloneTabBarProps) {
  const isStandalone = useStandaloneMode(forceStandalone);
  const { language, isRtl } = useLanguage();
  const { totalItemsCount } = useCart();
  const location = useLocation();

  if ((!isStandalone && !mobileWeb) || !visible) return null;

  const labels = LABELS[language] || LABELS.en;
  const path = location.pathname;

  const isHome = path === '/';
  const isShop = path === '/shop' || path.startsWith('/shop/') || path.startsWith('/category/');
  const isGifting = path === '/gifting' || path.startsWith('/occasions') || path.startsWith('/packaging');
  const isBag = path === '/cart';

  const baseTabClass =
    'flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-semibold transition-colors focus-ring';
  const activeClass = 'text-[#1E3A2B] dark:text-[#D8B25C]';
  const inactiveClass = 'text-[#5C554C] hover:text-[#1E3A2B] dark:text-[#A8A199] dark:hover:text-[#FAF9F5]';

  return (
    <nav
      aria-label={labels.navAria}
      data-standalone-tab-bar
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-x-0 bottom-0 z-35 border-t border-[#C7982F]/35 bg-[var(--color-surface,#FFFCF7)]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(4,40,33,0.08)] dark:bg-[#131A18]/95 dark:border-[#C7982F]/30"
    >
      <div className="mx-auto flex max-w-xl items-stretch justify-around px-1">
        <Link
          to="/"
          data-tab="home"
          aria-current={isHome ? 'page' : undefined}
          className={`${baseTabClass} ${isHome ? activeClass : inactiveClass}`}
        >
          <Home size={19} aria-hidden="true" />
          <span>{labels.home}</span>
        </Link>

        <Link
          to="/shop"
          data-tab="shop"
          aria-current={isShop ? 'page' : undefined}
          className={`${baseTabClass} ${isShop ? activeClass : inactiveClass}`}
        >
          <Store size={19} aria-hidden="true" />
          <span>{labels.shop}</span>
        </Link>


        <button
          type="button"
          data-tab="barkat"
          aria-label={labels.barkatAria}
          onClick={() => openConcierge()}
          className={`${baseTabClass} ${inactiveClass} bg-transparent border-0 cursor-pointer`}
        >
          {/* Same 19px icon slot as the other tabs, so every label shares one line; the crest rises out of it. */}
          <span aria-hidden="true" className="relative block h-[19px] w-10">
            <span className="absolute bottom-0 left-1/2 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full border border-[#C7982F]/60 bg-[#042821] p-[6px] shadow-[0_6px_16px_-6px_rgba(4,40,33,0.5)] ring-4 ring-[var(--color-surface,#FFFCF7)] dark:ring-[#131A18]">
              <AllBarkaCrestVector />
            </span>
          </span>
          <span>{labels.barkat}</span>
        </button>

        <Link
          to="/gifting"
          data-tab="gifting"
          aria-current={isGifting ? 'page' : undefined}
          className={`${baseTabClass} ${isGifting ? activeClass : inactiveClass}`}
        >
          <Gift size={19} aria-hidden="true" />
          <span>{labels.gifting}</span>
        </Link>

        <Link
          to="/cart"
          data-tab="bag"
          aria-current={isBag ? 'page' : undefined}
          className={`${baseTabClass} relative ${isBag ? activeClass : inactiveClass}`}
        >
          <span className="relative inline-flex">
            <ShoppingBag size={19} aria-hidden="true" />
            {totalItemsCount > 0 && (
              <span
                data-tab-bag-count
                className="absolute -end-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#1E3A2B] px-1 text-[10px] font-bold text-[#FAF9F5] dark:bg-[#C7982F] dark:text-[#111917]"
              >
                {totalItemsCount > 99 ? '99+' : totalItemsCount}
              </span>
            )}
          </span>
          <span>{labels.bag}</span>
        </Link>

      </div>
    </nav>
  );
}
