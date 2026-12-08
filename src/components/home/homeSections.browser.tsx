// Browser: the home's below-the-fold sections are separate chunks. Their code is fetched right after
// the first paint, with a same-size placeholder until it arrives, so the hero paints without them. Selected through package.json "imports" (#home-sections, "browser").
// Node (tests, SSR) gets the real components synchronously from homeSections.node.tsx.
import { Suspense, lazy, useEffect, useState, type ComponentType } from 'react';

const loaders = {
  collections: () => import('../SignatureCollectionsSection'),
  showcase: () => import('../HouseSelectionsSection'),
  occasions: () => import('../GiftingAtelierSection'),
  reviews: () => import('../PatronVoicesSection'),
  story: () => import('./BarakahStoryBand'),
  luck: () => import('../GiftLuckWidget'),
};

let started = false;
/** Fetch every section's code now (idempotent). */
export function preloadHomeSections(): void {
  if (started) return;
  started = true;
  Object.values(loaders).forEach(load => { void load().catch(() => {}); });
}

function deferred<P extends object>(load: () => Promise<{ default: ComponentType<P> }>, placeholderClass: string) {
  const Lazy = lazy(load);
  function DeferredSection(props: P) {
    // First paint shows the placeholder; the effect (which runs after that paint, with no timer) starts
    // the downloads, so they never compete with the hero's CSS, fonts and image.
    const [ready, setReady] = useState(started);
    useEffect(() => { preloadHomeSections(); setReady(true); }, []);
    // Placeholder keeps the section's usual height so nothing jumps when it arrives.
    const placeholder = placeholderClass ? <div aria-hidden="true" className={`w-full ${placeholderClass}`} /> : null;
    if (!ready) return placeholder;
    return <Suspense fallback={placeholder}><Lazy {...props} /></Suspense>;
  }
  return DeferredSection;
}

// Heights measured on the live design (390 px phone / 1280 px desktop), 8 Dec 2026.
export const SignatureCollectionsSection = deferred(loaders.collections, 'min-h-[740px] lg:min-h-[2100px]');
export const HouseSelectionsSection = deferred(loaders.showcase, 'min-h-[700px] lg:min-h-[940px]');
export const GiftingAtelierSection = deferred(loaders.occasions, 'min-h-[1350px] lg:min-h-[970px]');
export const PatronVoicesSection = deferred(loaders.reviews, 'min-h-[600px]');
export const BarakahStoryBand = deferred(loaders.story, 'min-h-[1350px] lg:min-h-[1020px]');
/** Floating "try your luck" box (a portal; no placeholder needed). */
export const GiftLuckWidget = deferred(loaders.luck, '');
