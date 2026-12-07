import { useEffect } from 'react';

type LenisLike = { scrollTo: (target: string | number | HTMLElement, options?: Record<string, unknown>) => void; stop: () => void; start: () => void; destroy: () => void; raf: (time: number) => void; on: (event: 'scroll', cb: () => void) => void };

declare global {
  interface Window { __abLenis?: LenisLike }
}

/**
 * Lenis smooth scroll wired to GSAP ScrollTrigger, only on award pages and never with reduced motion.
 * Both libraries load on the client after first paint, so they never block the hero.
 * Lenis pauses while any modal holds the shared body scroll lock (cart drawer, sheets, menus).
 */
export function useSmoothScroll(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    let disposed = false;
    let cleanup = () => {};
    (async () => {
      const [{ default: Lenis }, { default: gsap }, { ScrollTrigger }] = await Promise.all([
        import('lenis'),
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (disposed) return;
      gsap.registerPlugin(ScrollTrigger);
      const lenis = new Lenis({ duration: 1.1, easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true }) as unknown as LenisLike;
      lenis.on('scroll', ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      const syncLock = () => (document.body.style.overflow === 'hidden' ? lenis.stop() : lenis.start());
      const observer = new MutationObserver(syncLock);
      observer.observe(document.body, { attributes: true, attributeFilter: ['style'] });
      syncLock();
      window.__abLenis = lenis;
      cleanup = () => {
        observer.disconnect();
        gsap.ticker.remove(tick);
        lenis.destroy();
        if (window.__abLenis === lenis) delete window.__abLenis;
      };
    })().catch(() => { /* native scrolling stays */ });
    return () => { disposed = true; cleanup(); };
  }, [enabled]);
}

export function scrollToSection(selector: string) {
  if (typeof window === 'undefined') return;
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return;
  if (window.__abLenis) window.__abLenis.scrollTo(el, { offset: -8 });
  else el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}
