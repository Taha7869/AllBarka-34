import React, { useCallback, useMemo, useState } from 'react';
import { Outlet, useLocation, useOutletContext } from 'react-router-dom';
import type { Product } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { AwardDock, AwardFooter, AwardHeader } from './AwardChrome';
import PlateSheet from './PlateSheet';
import { useSmoothScroll } from './useSmoothScroll';
import { ap } from './paths';
// Styles: ./award.css is loaded with this route's chunk from App.tsx (keeps this module importable in node tests).

/** What RootLayout already gives every page (cart, overlays); award pages reuse it untouched. */
export interface StoreOutletContext {
  handleAddToCart: (productId: string, weight: string, quantity?: number) => void;
  setCartOpen: (open: boolean) => void;
  setHamperModalOpen?: (open: boolean) => void;
  setSelectedQuickViewProduct?: (product: Product) => void;
}

export interface AwardOutletContext extends StoreOutletContext {
  openPlate: (productId: string) => void;
  openAtelier: () => void;
}

export function useAwardContext() {
  return useOutletContext<AwardOutletContext>();
}

export default function AwardLayout() {
  const store = useOutletContext<StoreOutletContext>();
  const { language, isRtl } = useLanguage();
  const reduced = usePrefersReducedMotion();
  const [plateId, setPlateId] = useState<string | null>(null);
  const { pathname } = useLocation();
  // Cream pages (the pantry) need a dark header until it turns solid emerald on scroll.
  const headerTone = pathname.startsWith(ap('/shop')) ? 'dark' : 'light';
  useSmoothScroll(!reduced);

  const openAtelier = useCallback(() => store?.setHamperModalOpen?.(true), [store]);
  const openBag = useCallback(() => store?.setCartOpen?.(true), [store]);
  const closePlate = useCallback(() => setPlateId(null), []);
  const context = useMemo<AwardOutletContext>(() => ({ ...store, openPlate: setPlateId, openAtelier }), [store, openAtelier]);

  return (
    <div className="ab-root" data-lang={language} dir={isRtl ? 'rtl' : 'ltr'} lang={language} data-testid="award-root">
      <AwardHeader onOpenAtelier={openAtelier} onOpenBag={openBag} tone={headerTone} />
      <div id="award-main">
        <Outlet context={context} />
      </div>
      <AwardFooter onOpenAtelier={openAtelier} />
      <AwardDock onOpenAtelier={openAtelier} onOpenBag={openBag} />
      {plateId && (
        <PlateSheet
          id={plateId}
          onClose={closePlate}
          onAdd={(id, portion, qty) => store?.handleAddToCart?.(id, portion, qty)}
          onOpenBag={openBag}
        />
      )}
    </div>
  );
}
