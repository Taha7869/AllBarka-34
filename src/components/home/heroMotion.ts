import gsap from 'gsap';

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
  if (art) gsap.set(art, { clipPath: `inset(${LID_START}% 0% 0% 0%)` });
  if (film) gsap.set(film, { scale: 1.14, transformOrigin: '50% 60%' });
  if (line) gsap.set(line, { top: `${LID_START}%`, opacity: 0 });
}

export function playHeroLid(art: HTMLElement | null, film: HTMLElement | null, line: HTMLElement | null) {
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
  [art, film, line].forEach((el) => {
    if (el) gsap.killTweensOf(el);
  });
  if (art) gsap.set(art, { clearProps: 'clipPath' });
  if (film) gsap.set(film, { clearProps: 'transform,transformOrigin' });
  if (line) gsap.set(line, { clearProps: 'top,opacity' });
}
