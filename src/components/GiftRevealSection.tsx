import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Baby, Compass, Heart, Moon, RotateCcw, Sparkles } from 'lucide-react';
import AnimatedContent from './AnimatedContent';
import CardSwipe, { type CardSwipeItem } from './CardSwipe';
import type { GiftBoxHandle } from './gift-box/GiftBox';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';

// three.js is only downloaded once the section nears the viewport.
const GiftBox = lazy(() => import('./gift-box/GiftBox'));

const BRAND_EMERALD = '#1E3A2B';
const BRAND_GOLD = '#C7982F';

const OCCASIONS = [
  { id: 'wedding', path: '/shop/celebration-boxes?occasion=wedding', icon: Heart },
  { id: 'umrah', path: '/shop/celebration-boxes?occasion=umrah', icon: Compass },
  { id: 'ramadan', path: '/shop?occasion=ramadan', icon: Moon },
  { id: 'birth', path: '/shop/celebration-boxes?occasion=birth', icon: Baby },
  { id: 'custom', path: '/gifting', icon: Sparkles }
] as const;

export default function GiftRevealSection() {
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<GiftBoxHandle>(null);
  const [near, setNear] = useState(false);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || near) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '400px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  const cards: CardSwipeItem[] = OCCASIONS.map(({ id, path, icon: Icon }) => ({
    id,
    title: t(`giftReveal.${id}`),
    description: t(`giftReveal.${id}Copy`),
    icon: <Icon size={26} strokeWidth={1.5} aria-hidden="true" />,
    action: (
      <Link
        to={path}
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#1E3A2B] px-5 text-sm font-semibold text-[#FDFBF7] transition-colors hover:bg-[#042821] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7982F] dark:bg-[#C7982F] dark:text-[#042821] dark:hover:bg-[#E4C783]"
      >
        {t('giftReveal.explore')}
        <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    )
  }));

  const swipe = (
    <CardSwipe
      items={cards}
      label={t('giftReveal.carousel')}
      dotLabel={i => `${t('giftReveal.dot')} ${i}`}
      itemWidth={280}
      itemHeight={330}
    />
  );

  return (
    <section
      aria-labelledby="gift-reveal-title"
      className="w-full overflow-hidden bg-surface-subtle py-16 sm:py-24"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:px-8">
        <AnimatedContent distance={40} duration={0.9} stagger={0.1} ease="power3.out" className="text-center lg:text-start">
          <span dir="auto" className="mb-3 block text-[10px] font-bold uppercase tracking-[0.3em] text-[#806326] dark:text-[#E4C783]">
            {t('giftReveal.eyebrow')}
          </span>
          <h2 id="gift-reveal-title" dir="auto" className="font-serif text-3xl leading-tight text-ink sm:text-5xl">
            {t('giftReveal.title')}
          </h2>
          <p dir="auto" className="mx-auto mt-5 max-w-md text-base leading-relaxed text-ink-muted lg:mx-0">
            {t('giftReveal.copy')}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            <Link
              to="/gifting"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#C7982F]/60 px-6 text-sm font-semibold text-ink transition-colors hover:bg-[#C7982F]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7982F]"
            >
              {t('giftReveal.browse')}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            {opened && (
              <button
                type="button"
                onClick={() => {
                  boxRef.current?.reset();
                  setOpened(false);
                }}
                className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7982F]"
              >
                <RotateCcw size={15} aria-hidden="true" />
                {t('giftReveal.again')}
              </button>
            )}
          </div>
        </AnimatedContent>

        <div className="relative">
          <div ref={stageRef} className="relative mx-auto h-[440px] w-full max-w-[520px] text-[#C7982F]">
            {near && (
              <Suspense fallback={null}>
                <GiftBox
                  ref={boxRef}
                  theme={isDark ? 'dark' : 'light'}
                  size={300}
                  grow={1.25}
                  boxColor={BRAND_EMERALD}
                  ribbonColor={BRAND_GOLD}
                  label={t('giftReveal.boxLabel')}
                  onOpen={() => setOpened(true)}
                >
                  {swipe}
                </GiftBox>
              </Suspense>
            )}
          </div>
          <p
            dir="auto"
            aria-hidden={opened}
            className={`text-center text-xs font-medium uppercase tracking-[0.25em] text-ink-muted transition-opacity duration-500 ${opened ? 'opacity-0' : 'opacity-100'}`}
          >
            {t('giftReveal.hint')}
          </p>
        </div>
      </div>
    </section>
  );
}
