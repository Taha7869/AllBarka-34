type Gsap = typeof import('gsap').default;
type Timeline = ReturnType<Gsap['timeline']>;

/** GSAP loads after first paint (it is only needed once the opener lifts), keeping it off the critical path. */
let gsapLoad: Promise<Gsap> | null = null;
let gsapReady: Gsap | null = null;
export function loadGsap(): Promise<Gsap> {
  if (!gsapLoad) gsapLoad = import('gsap').then(m => (gsapReady = m.default));
  return gsapLoad;
}

/**
 * Shahi Dastarkhwan hero entrance (GSAP core only, no plugins).
 *
 * "Lid-lift": the film plate is revealed upward from a low edge, the way a
 * presentation-box lid rises, while a single 1px brushed-gold hairline rides
 * the opening edge and fades. Underneath, the photograph "scale-settles" from a
 * slight zoom to rest. Copy keeps its own CSS word masks (see cinematic.css).
 *
 * Callers must skip this entirely under prefers-reduced-motion.
 */
export const LID_START = 46; // % of the plate still covered when the lid starts lifting

export function armHeroLid(art: HTMLElement | null, film: HTMLElement | null, line: HTMLElement | null) {
  // Plain inline styles (same values GSAP used to set) so the plate never flashes before GSAP arrives.
  if (art) art.style.clipPath = `inset(${LID_START}% 0% 0% 0%)`;
  if (film) {
    film.style.transform = 'scale(1.14)';
    film.style.transformOrigin = '50% 60%';
  }
  if (line) {
    line.style.top = `${LID_START}%`;
    line.style.opacity = '0';
  }
}

export async function playHeroLid(art: HTMLElement | null, film: HTMLElement | null, line: HTMLElement | null): Promise<Timeline> {
  const gsap = await loadGsap();
  const tl = gsap.timeline({
    defaults: { overwrite: 'auto' },
    onComplete: () => {
      // Hand the plate back to CSS/scroll-depth code with no inline leftovers.
      if (art) gsap.set(art, { clearProps: 'clipPath' });
      if (film) gsap.set(film, { clearProps: 'transform,transformOrigin' });
    },
  });
  if (art) tl.to(art, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' }, 0);
  if (line) {
    tl.to(line, { opacity: 1, duration: 0.25, ease: 'power1.out' }, 0.05)
      .to(line, { top: '0%', duration: 1.5, ease: 'expo.inOut' }, 0)
      .to(line, { opacity: 0, duration: 0.5, ease: 'power1.in' }, 1.15);
  }
  if (film) tl.to(film, { scale: 1, duration: 2.4, ease: 'power3.out' }, 0.1);
  return tl;
}

export function resetHeroLid(art: HTMLElement | null, film: HTMLElement | null, line: HTMLElement | null) {
  if (gsapReady) {
    const gsap = gsapReady;
    [art, film, line].forEach((el) => {
      if (el) gsap.killTweensOf(el);
    });
  }
  if (art) art.style.removeProperty('clip-path');
  if (film) {
    film.style.removeProperty('transform');
    film.style.removeProperty('transform-origin');
  }
  if (line) {
    line.style.removeProperty('top');
    line.style.removeProperty('opacity');
  }
}
