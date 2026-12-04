import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

/**
 * One-time "this photo opens details" cue for new visitors.
 *
 * - Lives inside a card that really is a link (so the promise is true).
 * - Absolute overlay with pointer-events:none, rendered only on the client after
 *   the visitor check: zero layout shift and no hydration mismatch.
 * - Plays once, on the first candidate card that is fully in view, for about 3 s, then fades.
 * - Remembered in localStorage (`allbarka_photo_hint_seen=1`) the moment it
 *   plays; any tap, click or key press on the card dismisses it at once.
 * - Reduced motion: no ripple or pulse, just a still pill that fades.
 * - Says "Tap" on touch screens and "Click" with a mouse.
 */
export const PHOTO_HINT_KEY = 'allbarka_photo_hint_seen';
const SHOW_MS = 3200;

const LABELS = {
  en: { touch: 'Tap to explore', mouse: 'Click to explore' },
  ur: { touch: 'تفصیل دیکھیں', mouse: 'تفصیل دیکھیں' },
  ar: { touch: 'اضغط للاستكشاف', mouse: 'انقر للاستكشاف' },
} as const;

function alreadySeen() {
  try {
    return window.localStorage.getItem(PHOTO_HINT_KEY) === '1';
  } catch {
    return true; // storage blocked: never nag
  }
}
function markSeen() {
  try {
    window.localStorage.setItem(PHOTO_HINT_KEY, '1');
  } catch {
    /* ignore */
  }
}

type Phase = 'off' | 'armed' | 'playing' | 'leaving';

// Several candidate cards may carry a hint; only the first one fully on screen plays.
let claimedThisPage = false;
const CLAIM_EVENT = 'allbarka:photo-hint-claimed';

export default function PhotoTapHint() {
  const { language, isRtl } = useLanguage();
  const reducedMotion = usePrefersReducedMotion();
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const [phase, setPhase] = useState<Phase>('off');
  const [fine, setFine] = useState(false);

  // Decide on the client only.
  useEffect(() => {
    if (typeof window === 'undefined' || alreadySeen()) return;
    setFine(Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches));
    setPhase('armed');
  }, []);

  // Start when the card is mostly visible; dismiss on any interaction with it.
  useEffect(() => {
    if (phase !== 'armed') return;
    const card = rootRef.current?.parentElement;
    if (!card) return;
    let timer = 0;
    const dismiss = () => {
      markSeen();
      claimedThisPage = true;
      setPhase('off');
      window.dispatchEvent(new Event(CLAIM_EVENT));
    };
    const standDown = () => setPhase((current) => (current === 'armed' ? 'off' : current));
    window.addEventListener(CLAIM_EVENT, standDown);
    card.addEventListener('pointerdown', dismiss, { once: true });
    card.addEventListener('keydown', dismiss, { once: true });
    const start = () => {
      if (claimedThisPage || alreadySeen()) {
        setPhase('off');
        return;
      }
      claimedThisPage = true;
      markSeen();
      setPhase('playing');
      window.dispatchEvent(new Event(CLAIM_EVENT));
    };
    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver === 'undefined') {
      timer = window.setTimeout(start, 600);
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.intersectionRatio >= 0.92)) {
            observer?.disconnect();
            timer = window.setTimeout(start, 450);
          }
        },
        { threshold: [0.92] },
      );
      observer.observe(card);
    }
    return () => {
      observer?.disconnect();
      window.clearTimeout(timer);
      card.removeEventListener('pointerdown', dismiss);
      card.removeEventListener('keydown', dismiss);
      window.removeEventListener(CLAIM_EVENT, standDown);
    };
  }, [phase]);

  // While playing, any tap still dismisses; after the fade, unmount.
  useEffect(() => {
    if (phase !== 'playing' && phase !== 'leaving') return;
    const card = rootRef.current?.parentElement;
    const stop = () => setPhase('off');
    card?.addEventListener('pointerdown', stop, { once: true });
    const timer = phase === 'leaving' ? window.setTimeout(stop, 700) : window.setTimeout(() => setPhase('leaving'), SHOW_MS);
    return () => {
      card?.removeEventListener('pointerdown', stop);
      window.clearTimeout(timer);
    };
  }, [phase]);

  if (phase === 'off') return null;
  const labels = LABELS[language as keyof typeof LABELS] || LABELS.en;
  return (
    <span
      ref={rootRef}
      aria-hidden="true"
      data-photo-hint={phase}
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`photo-tap-hint pointer-events-none absolute inset-0 z-[4] ${reducedMotion ? 'is-still' : ''}`}
    >
      {phase !== 'armed' && (
        <span className="photo-tap-hint-stage">
          <span className="photo-tap-hint-ring" />
          <span className="photo-tap-hint-ring photo-tap-hint-ring--late" />
          <span className="photo-tap-hint-dot" />
          <span dir="auto" className="photo-tap-hint-pill">
            {fine ? labels.mouse : labels.touch}
          </span>
        </span>
      )}
    </span>
  );
}
