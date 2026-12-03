import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Pause, Play } from 'lucide-react';

/**
 * HeroFilm — the home page's moving opening, cut from the store's own photographs.
 *
 * Each scene gets a slow camera move (push, pull or drift) and dissolves into the next,
 * with a brief gilt light pass at every cut. Only transform and opacity animate (GPU),
 * the first frame is the LCP image, the other frames load after the page is idle, and the
 * film pauses itself off-screen or in a background tab. Under prefers-reduced-motion the
 * film is a still frame and the scene buttons switch photographs instantly.
 */

export type FilmMove = 'push' | 'pull' | 'drift-a' | 'drift-b';

export interface HeroFilmScene {
  id: string;
  src: string;
  mobileSrc?: string;
  width: number;
  height: number;
  /** object-position for wide screens, e.g. '62% 45%'. */
  focus?: string;
  /** object-position when the mobile source is not supplied. */
  mobileFocus?: string;
  alt: string;
  caption: string;
  path: string;
  move: FilmMove;
}

export interface HeroFilmLabels {
  group: string;
  pause: string;
  play: string;
  scene: (index: number, total: number, caption: string) => string;
  shop: (caption: string) => string;
}

export interface HeroFilmProps {
  scenes: HeroFilmScene[];
  reducedMotion: boolean;
  labels: HeroFilmLabels;
  /** Key that forces the first frame to re-mount (e.g. when the merchant changes the hero image). */
  frameKey?: string;
  /** Renders the scene controls into the hero's bottom bar instead of the film layer. */
  renderControls?: (controls: React.ReactNode, caption: React.ReactNode) => React.ReactNode;
  /** Ref + class for the plate that wraps the film (the hero applies its scroll depth here). */
  plateRef?: React.Ref<HTMLDivElement>;
  plateClassName?: string;
  /** Holds the film on its first frame (camera and clock stopped) until the opening curtain lifts. */
  hold?: boolean;
}

export const FILM_SCENE_MS = 6400;
export const FILM_FADE_MS = 1700;
const FILM_EASE = 'cubic-bezier(0.33, 0, 0.67, 1)';

const MOVES: Record<FilmMove, Keyframe[]> = {
  push: [
    { transform: 'scale(1.02) translate3d(0, 0, 0)' },
    { transform: 'scale(1.12) translate3d(-1.2%, -1.5%, 0)' },
  ],
  pull: [
    { transform: 'scale(1.13) translate3d(0.8%, -0.9%, 0)' },
    { transform: 'scale(1.02) translate3d(0, 0, 0)' },
  ],
  'drift-a': [
    { transform: 'scale(1.08) translate3d(2.1%, 0.4%, 0)' },
    { transform: 'scale(1.08) translate3d(-2.1%, -0.4%, 0)' },
  ],
  'drift-b': [
    { transform: 'scale(1.08) translate3d(-2.1%, 0.5%, 0)' },
    { transform: 'scale(1.08) translate3d(2.1%, -0.5%, 0)' },
  ],
};

/** A single merchant photograph settles once (under five seconds, so no pause control is needed). */
const SETTLE: Keyframe[] = [{ transform: 'scale(1.08) translate3d(0, 0, 0)' }, { transform: 'scale(1.02) translate3d(0, 0, 0)' }];
const SETTLE_MS = 2600;

function firstTransform(scene: HeroFilmScene | undefined, single: boolean) {
  const frames = single ? SETTLE : MOVES[scene?.move || 'push'];
  return String(frames[0].transform);
}

/** Dispatched once when the first frame has painted, so the opening curtain can lift onto it. */
export const HERO_READY_EVENT = 'allbarka:hero-ready';

export default function HeroFilm({ scenes, reducedMotion, labels, frameKey, renderControls, plateRef, plateClassName, hold = false }: HeroFilmProps) {
  const total = scenes.length;
  const [active, setActive] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [autoPaused, setAutoPaused] = useState(false);
  const [loadFrames, setLoadFrames] = useState(false);
  const [loaded, setLoaded] = useState<boolean[]>(() => scenes.map((_, index) => index === 0));
  const [firstHidden, setFirstHidden] = useState(false);
  const [cut, setCut] = useState(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const moverRefs = useRef<Array<HTMLDivElement | null>>([]);
  const sweepRef = useRef<HTMLDivElement | null>(null);
  const animationsRef = useRef<Map<number, Animation>>(new Map());
  const timerRef = useRef<number>(0);
  const sceneStartRef = useRef<number>(0);
  const remainingRef = useRef<number>(FILM_SCENE_MS);
  const readySentRef = useRef(false);
  const activeRef = useRef(0);
  activeRef.current = active;

  const single = total === 1;
  // `moving` drives the camera; `playing` also needs more than one scene to run the clock.
  const moving = !reducedMotion && !hold && !userPaused && !autoPaused;
  const playing = moving && total > 1;

  // Reset when the scene list itself changes (merchant hero, language).
  useEffect(() => {
    setActive(0);
    setLoaded(scenes.map((_, index) => index === 0));
    setFirstHidden(false);
    remainingRef.current = FILM_SCENE_MS;
  }, [frameKey, total]); // eslint-disable-line react-hooks/exhaustive-deps

  const announceReady = useCallback(() => {
    if (readySentRef.current || typeof window === 'undefined') return;
    readySentRef.current = true;
    window.dispatchEvent(new Event(HERO_READY_EVENT));
  }, []);

  // Defer the remaining frames until the page is idle (never competes with the LCP image).
  useEffect(() => {
    if (total < 2 || typeof window === 'undefined') return;
    if (reducedMotion) return; // still frames load only when a visitor asks for one
    let idleHandle = 0;
    let timeoutHandle = 0;
    const start = () => {
      const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number };
      if (w.requestIdleCallback) idleHandle = w.requestIdleCallback(() => setLoadFrames(true), { timeout: 2500 });
      else timeoutHandle = window.setTimeout(() => setLoadFrames(true), 1200);
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      window.removeEventListener('load', start);
      const w = window as Window & { cancelIdleCallback?: (handle: number) => void };
      if (idleHandle && w.cancelIdleCallback) w.cancelIdleCallback(idleHandle);
      if (timeoutHandle) window.clearTimeout(timeoutHandle);
    };
  }, [reducedMotion, total]);

  // Pause off-screen and in background tabs.
  useEffect(() => {
    if (typeof window === 'undefined' || total < 2) return;
    const root = rootRef.current;
    let offscreen = false;
    let hidden = document.visibilityState === 'hidden';
    const sync = () => setAutoPaused(offscreen || hidden);
    const onVisibility = () => {
      hidden = document.visibilityState === 'hidden';
      sync();
    };
    document.addEventListener('visibilitychange', onVisibility);
    let observer: IntersectionObserver | null = null;
    if (root && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => {
          offscreen = !entry.isIntersecting;
          sync();
        },
        { threshold: 0.05 },
      );
      observer.observe(root);
    }
    sync();
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      observer?.disconnect();
    };
  }, [total]);

  // Camera move for the active frame (Web Animations API, so pausing is exact).
  useEffect(() => {
    const mover = moverRefs.current[active];
    const animations = animationsRef.current;
    if (reducedMotion || !mover || typeof mover.animate !== 'function') {
      animations.forEach((animation) => animation.cancel());
      animations.clear();
      return;
    }
    const existing = animations.get(active);
    if (existing) existing.cancel();
    const animation = mover.animate(single ? SETTLE : MOVES[scenes[active]?.move || 'push'], {
      duration: single ? SETTLE_MS : FILM_SCENE_MS + FILM_FADE_MS,
      easing: single ? 'cubic-bezier(0.16, 1, 0.3, 1)' : FILM_EASE,
      fill: 'forwards',
    });
    animations.set(active, animation);
    // Let the outgoing frame keep moving while it dissolves, then release it.
    const release = window.setTimeout(() => {
      animations.forEach((item, index) => {
        if (index !== active) {
          item.cancel();
          animations.delete(index);
        }
      });
    }, FILM_FADE_MS + 80);
    return () => window.clearTimeout(release);
  }, [active, reducedMotion, scenes, single]);

  // Hold, pause and resume the camera exactly where it is.
  useEffect(() => {
    animationsRef.current.forEach((animation) => {
      if (moving) {
        if (animation.playState === 'paused') animation.play();
      } else if (animation.playState === 'running') {
        animation.pause();
      }
    });
  }, [moving, active, scenes, single]);

  // Gilt light pass across every cut (not on the first frame).
  useEffect(() => {
    const sweep = sweepRef.current;
    if (!cut || reducedMotion || !sweep || typeof sweep.animate !== 'function') return;
    sweep.animate(
      [
        { transform: 'translate3d(-130%, 0, 0) skewX(-14deg)', opacity: 0 },
        { opacity: 0.55, offset: 0.35 },
        { opacity: 0.4, offset: 0.7 },
        { transform: 'translate3d(130%, 0, 0) skewX(-14deg)', opacity: 0 },
      ],
      { duration: 1900, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }, [cut, reducedMotion]);

  const nextLoadedIndex = useCallback(
    (from: number) => {
      for (let step = 1; step <= total; step += 1) {
        const candidate = (from + step) % total;
        if (loaded[candidate] && !(candidate === 0 && firstHidden)) return candidate;
      }
      return from;
    },
    [firstHidden, loaded, total],
  );

  // Scene clock with exact pause/resume (re-arming never restarts a scene from zero).
  useEffect(() => {
    window.clearTimeout(timerRef.current);
    if (sceneStartRef.current) {
      const elapsed = performance.now() - sceneStartRef.current;
      remainingRef.current = Math.max(400, remainingRef.current - elapsed);
      sceneStartRef.current = 0;
    }
    if (!playing) return;
    sceneStartRef.current = performance.now();
    timerRef.current = window.setTimeout(() => {
      sceneStartRef.current = 0;
      remainingRef.current = FILM_SCENE_MS;
      const current = activeRef.current;
      const next = nextLoadedIndex(current);
      if (next !== current) {
        setActive(next);
        setCut((value) => value + 1);
      }
    }, remainingRef.current);
    return () => window.clearTimeout(timerRef.current);
  }, [playing, active, nextLoadedIndex]);

  const goTo = (index: number) => {
    if (index === active) return;
    if (!loaded[index]) setLoadFrames(true);
    remainingRef.current = FILM_SCENE_MS;
    sceneStartRef.current = 0;
    setActive(index);
    setCut((value) => value + 1);
  };

  const markLoaded = (index: number) => {
    setLoaded((current) => {
      if (current[index]) return current;
      const next = [...current];
      next[index] = true;
      return next;
    });
  };

  const scene = scenes[active] || scenes[0];
  const showControls = total > 1;

  const controls = showControls ? (
    <div className="hero-film-controls flex items-center gap-1 sm:gap-2" data-film-state={playing ? 'playing' : reducedMotion ? 'still' : 'paused'}>
      <div role="group" aria-label={labels.group} className="flex items-center">
        {scenes.map((item, index) => {
          const current = index === active;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => goTo(index)}
              aria-label={labels.scene(index + 1, total, item.caption)}
              aria-current={current ? 'true' : undefined}
              className="group relative flex h-11 w-10 sm:w-12 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#E4C783] rounded-sm"
            >
              <span aria-hidden="true" className="relative block h-[2px] w-full overflow-hidden rounded-full bg-[#FDFBF7]/25 group-hover:bg-[#FDFBF7]/45 transition-colors">
                {current && (
                  <span
                    key={`fill-${active}-${cut}`}
                    className="hero-film-tick-fill absolute inset-y-0 start-0 block w-full origin-left rtl:origin-right bg-[#E4C783]"
                    style={
                      reducedMotion
                        ? { transform: 'scaleX(1)' }
                        : {
                            animation: `hero-film-tick ${FILM_SCENE_MS}ms linear forwards`,
                            animationPlayState: playing ? 'running' : 'paused',
                          }
                    }
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>
      {!reducedMotion && (
        <button
          type="button"
          onClick={() => setUserPaused((value) => !value)}
          aria-label={userPaused ? labels.play : labels.pause}
          aria-pressed={userPaused}
          className="ms-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#FDFBF7]/85 transition-colors hover:bg-[#FDFBF7]/10 hover:text-[#FDFBF7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E4C783]"
        >
          {userPaused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
        </button>
      )}
    </div>
  ) : null;

  const caption = showControls ? (
    <Link
      to={scene.path}
      aria-label={labels.shop(scene.caption)}
      className="hero-film-caption group flex w-fit max-w-full min-h-[44px] min-w-0 items-center gap-2 text-[13px] sm:text-sm text-[#FDFBF7]/85 hover:text-[#FDFBF7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E4C783] rounded-sm"
    >
      <span key={scene.id} dir="auto" className="hero-film-caption-text min-w-0 truncate">
        {scene.caption}
      </span>
      <ArrowUpRight size={15} aria-hidden="true" className="shrink-0 text-[#E4C783] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
    </Link>
  ) : null;

  return (
    <>
      <div ref={plateRef} className={plateClassName}>
      <div ref={rootRef} className="hero-film absolute inset-0 overflow-hidden bg-[#031D18]">
        {scenes.map((item, index) => {
          const isActive = index === active;
          const mayLoad = index === 0 || loadFrames || loaded[index];
          return (
            <div
              key={index === 0 ? `first-${frameKey || ''}` : item.id}
              aria-hidden={!isActive}
              className="hero-film-layer absolute inset-0"
              style={{
                opacity: isActive ? 1 : 0,
                zIndex: isActive ? 2 : 1,
                transition: reducedMotion ? undefined : `opacity ${FILM_FADE_MS}ms ${FILM_EASE}`,
              }}
            >
              <div
                ref={(element) => {
                  moverRefs.current[index] = element;
                }}
                className="absolute inset-[-4%]"
                style={{ transform: reducedMotion ? 'none' : firstTransform(item, single), transformOrigin: '50% 45%' }}
              >
                <picture className={`${index === 0 ? 'heritage-hero-background ' : ''}block h-full w-full`}>
                  {mayLoad && item.mobileSrc && <source media="(max-width: 767px)" srcSet={item.mobileSrc} />}
                  {mayLoad && (
                    <img
                      src={item.src}
                      alt={isActive ? item.alt : ''}
                      width={item.width}
                      height={item.height}
                      loading={index === 0 ? 'eager' : 'lazy'}
                      fetchPriority={index === 0 ? 'high' : 'low'}
                      decoding={index === 0 ? 'sync' : 'async'}
                      onLoad={(event) => {
                        markLoaded(index);
                        if (index === 0) {
                          setFirstHidden(false);
                          // Wait for decode so the curtain lifts onto a painted frame.
                          const image = event.currentTarget;
                          if (typeof image.decode === 'function') image.decode().catch(() => undefined).finally(announceReady);
                          else announceReady();
                        }
                      }}
                      onError={() => {
                        if (index === 0) {
                          setFirstHidden(true);
                          announceReady();
                        }
                      }}
                      style={{
                        visibility: index === 0 && firstHidden ? 'hidden' : 'visible',
                        objectPosition: item.focus || '50% 50%',
                        ['--mobile-focus' as string]: item.mobileFocus || item.focus || '50% 50%',
                      }}
                      className="hero-film-image h-full w-full object-cover"
                    />
                  )}
                </picture>
              </div>
            </div>
          );
        })}

        {/* Gilt light pass at each cut (decorative). */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[3] overflow-hidden mix-blend-soft-light">
          <div
            ref={sweepRef}
            className="absolute inset-y-[-10%] w-[45%] opacity-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(255,241,204,0) 0%, rgba(255,236,190,0.75) 48%, rgba(255,241,204,0) 100%)',
            }}
          />
        </div>
      </div>
      </div>
      {renderControls ? renderControls(controls, caption) : null}
    </>
  );
}
