import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage, type LanguageCode } from '../contexts/LanguageContext';
import { useStorefrontContent } from '../contexts/StorefrontContentContext';
import { contentText } from '../lib/storefrontContent';
import { useMerchandisingSettings } from '../contexts/MerchandisingContext';
import { getSeasonalTheme, pickLocalizedSeasonal } from '../lib/seasonalHomepage';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { AllBarkaCrestVector } from './AllBarkaLogo';
import HeroFilm, { type HeroFilmLabels, type HeroFilmScene } from './home/HeroFilm';
import { armHeroLid, playHeroLid, resetHeroLid } from './home/heroMotion';

export const PREMIUM_HERO_IMAGE = '/images/drafts-premium-20261122/01-hero-gift-box-dates.webp';
export const PREMIUM_HERO_MOBILE_IMAGE = '/images/film-20261130/01-hero-gift-box-dates-mobile.webp';

interface HeroCopy {
  eyebrow: string;
  headline: string;
  /** Trailing words of the headline set in italic gold (Latin) or gold (Urdu/Arabic). */
  headlineAccent: string;
  description: string;
  primaryCta: string;
  secondaryCta: string;
  caption: string;
  imageAlt: string;
  pillars: readonly [string, string, string];
}

export const PREMIUM_HERO_COPY: Record<LanguageCode, HeroCopy> = {
  en: {
    eyebrow: 'Barakah, to your table',
    headline: 'Heirloom dry fruits and signature gift boxes.',
    headlineAccent: 'signature gift boxes.',
    description:
      'Selected dates, mountain nuts, Grade-A Sargol saffron and hand-ribboned hampers — graded and packed fresh to order in Lahore.',
    primaryCta: 'Explore Dry Fruits',
    secondaryCta: 'Shop Gift Boxes',
    caption: 'The emerald presentation chest',
    imageAlt:
      'Open AllBarka matte emerald presentation gift box on warm travertine stone displaying dates, pistachios, almonds and walnuts',
    pillars: ['Hand-graded', 'Packed fresh in Lahore', 'Ribbon-tied gift boxes'],
  },
  ur: {
    eyebrow: 'برکت، دسترخوان تک',
    headline: 'خالص خشک میوہ جات اور نفیس گفٹ باکسز۔',
    headlineAccent: 'نفیس گفٹ باکسز۔',
    description:
      'منتخب کھجوریں، پہاڑی میوے، گریڈ اے سرگول زعفران اور ربن سے سجے ہیمپرز — لاہور میں تازہ چن کر پیک کیے جاتے ہیں۔',
    primaryCta: 'خشک میوہ جات دیکھیں',
    secondaryCta: 'گفٹ باکسز دیکھیں',
    caption: 'ایمرالڈ پریزنٹیشن گفٹ باکس',
    imageAlt:
      'البرکہ کا گہرے سبز رنگ کا کھلا گفٹ باکس جس میں کھجوریں، پستے، بادام اور اخروٹ سجے ہیں',
    pillars: ['ہاتھ سے منتخب', 'لاہور میں تازہ پیک', 'ربن بند گفٹ باکسز'],
  },
  ar: {
    eyebrow: 'البركة، إلى مائدتك',
    headline: 'فواكه مجففة فاخرة وصناديق هدايا مميزة.',
    headlineAccent: 'وصناديق هدايا مميزة.',
    description:
      'تمور مختارة ومكسرات جبلية وزعفران سرغول درجة أولى وسلال هدايا مزينة بالشرائط — تُفرز وتُعبأ طازجة عند الطلب في لاهور.',
    primaryCta: 'تسوق الفواكه المجففة',
    secondaryCta: 'تصفح صناديق الهدايا',
    caption: 'صندوق الزمرد الفاخر',
    imageAlt:
      'صندوق هدايا البركة باللون الأخضر الزمردي مفتوح على حجر الترافرتين الدافئ ويعرض التمور والفستق واللوز والجوز',
    pillars: ['مفروزة يدوياً', 'معبأة طازجة في لاهور', 'صناديق هدايا بشريط'],
  },
};

type Localized = Record<LanguageCode, string>;

interface FilmFrame {
  id: string;
  src: string;
  mobileSrc?: string;
  width: number;
  height: number;
  focus?: string;
  mobileFocus?: string;
  alt: Localized;
  caption: Localized;
  path: string;
  move: HeroFilmScene['move'];
}

const FILM = '/images/film-20261130';

/** The store's own photographs, cut as one film: chest → nuts → dates → saffron → hampers. */
const FILM_FRAMES: FilmFrame[] = [
  {
    id: 'chest',
    src: PREMIUM_HERO_IMAGE,
    // Portrait crop of the same photograph: crest and tray centred for phones (40 KB vs 147 KB).
    mobileSrc: PREMIUM_HERO_MOBILE_IMAGE,
    width: 1440,
    height: 900,
    // Wide screens show the whole frame; portrait tablets crop sideways, so keep the crest and lettering in view.
    focus: '66% 50%',
    mobileFocus: '50% 50%',
    alt: PREMIUM_HERO_COPY.en.imageAlt
      ? {
          en: PREMIUM_HERO_COPY.en.imageAlt,
          ur: PREMIUM_HERO_COPY.ur.imageAlt,
          ar: PREMIUM_HERO_COPY.ar.imageAlt,
        }
      : { en: '', ur: '', ar: '' },
    caption: {
      en: PREMIUM_HERO_COPY.en.caption,
      ur: PREMIUM_HERO_COPY.ur.caption,
      ar: PREMIUM_HERO_COPY.ar.caption,
    },
    path: '/gifting',
    move: 'push',
  },
  {
    id: 'nuts',
    src: `${FILM}/nuts-desktop.webp`,
    mobileSrc: `${FILM}/nuts-mobile.webp`,
    width: 1920,
    height: 1080,
    focus: '50% 50%',
    alt: {
      en: 'Brass bowls of pistachios, almonds, cashews, walnuts and dates on deep green velvet',
      ur: 'گہرے سبز مخمل پر پستے، بادام، کاجو، اخروٹ اور کھجوروں کے پیتل کے پیالے',
      ar: 'أوعية نحاسية من الفستق واللوز والكاجو والجوز والتمور على مخمل أخضر داكن',
    },
    caption: {
      en: 'Pistachios, almonds, walnuts & cashews',
      ur: 'پستہ، بادام، اخروٹ اور کاجو',
      ar: 'فستق ولوز وجوز وكاجو',
    },
    path: '/shop/dry-fruits',
    move: 'drift-a',
  },
  {
    id: 'dates',
    src: `${FILM}/dates-desktop.webp`,
    mobileSrc: `${FILM}/dates-mobile.webp`,
    width: 1600,
    height: 900,
    focus: '40% 55%',
    alt: {
      en: 'A plate of glossy dates on travertine stone beside an emerald linen curtain in window light',
      ur: 'کھڑکی کی روشنی میں تراورتین پتھر پر چمکدار کھجوروں کی پلیٹ اور سبز کپڑا',
      ar: 'طبق من التمور اللامعة على حجر الترافرتين بجانب ستارة كتان زمردية في ضوء النافذة',
    },
    caption: {
      en: 'Hand-sorted dates',
      ur: 'ہاتھ سے چنی کھجوریں',
      ar: 'تمور منتقاة يدوياً',
    },
    path: '/shop/dates',
    move: 'pull',
  },
  {
    id: 'saffron',
    src: `${FILM}/saffron-desktop.webp`,
    mobileSrc: `${FILM}/saffron-mobile.webp`,
    width: 1200,
    height: 675,
    focus: '50% 50%',
    alt: {
      en: 'Glass jar of crimson Sargol saffron with the gold AllBarka crest in warm morning light',
      ur: 'صبح کی گرم روشنی میں البرکہ کی سنہری مہر والی سرخ سرگول زعفران کی شیشی',
      ar: 'عبوة زجاجية من زعفران سرغول الأحمر بشعار البركة الذهبي في ضوء الصباح الدافئ',
    },
    caption: {
      en: 'Grade-A Sargol saffron',
      ur: 'گریڈ اے سرگول زعفران',
      ar: 'زعفران سرغول درجة أولى',
    },
    path: '/shop/herbs-spices',
    move: 'drift-b',
  },
  {
    id: 'hamper',
    src: `${FILM}/hamper-desktop.webp`,
    mobileSrc: `${FILM}/hamper-mobile.webp`,
    width: 1920,
    height: 1080,
    focus: '74% 50%',
    alt: {
      en: 'Open emerald AllBarka gift hamper with a gold crest, holding nuts, dates, a jar, an oil bottle and a card, on travertine',
      ur: 'سنہری مہر والا کھلا سبز البرکہ گفٹ ہیمپر جس میں میوے، کھجوریں، جار، تیل کی بوتل اور کارڈ ہیں',
      ar: 'سلة هدايا البركة الزمردية المفتوحة بشعار ذهبي وفيها مكسرات وتمور ومرطبان وزجاجة زيت وبطاقة على الترافرتين',
    },
    caption: {
      en: 'Ribbon-tied gift hampers',
      ur: 'ربن سے سجے گفٹ ہیمپرز',
      ar: 'سلال هدايا مزينة بالشرائط',
    },
    path: '/shop/celebration-boxes',
    move: 'push',
  },
];

const FILM_LABELS: Record<LanguageCode, HeroFilmLabels> = {
  en: {
    group: 'Film scenes',
    pause: 'Pause film',
    play: 'Play film',
    scene: (index, total, caption) => `Scene ${index} of ${total}: ${caption}`,
    shop: (caption) => `Shop: ${caption}`,
  },
  ur: {
    group: 'فلم کے مناظر',
    pause: 'فلم روکیں',
    play: 'فلم چلائیں',
    scene: (index, total, caption) => `منظر ${index} از ${total}: ${caption}`,
    shop: (caption) => `خریدیں: ${caption}`,
  },
  ar: {
    group: 'مشاهد العرض',
    pause: 'إيقاف العرض',
    play: 'تشغيل العرض',
    scene: (index, total, caption) => `المشهد ${index} من ${total}: ${caption}`,
    shop: (caption) => `تسوق: ${caption}`,
  },
};

/** Fired by the opening curtain in index.html once it starts lifting (or immediately when skipped). */
const OPENING_LIFT_EVENT = 'allbarka:opening-lift';

export interface PremiumHeroPrototypeProps {
  reducedMotionOverride?: boolean;
  heroImageSrc?: string;
  seasonalDate?: Date;
}

export default function PremiumHeroPrototype({
  reducedMotionOverride,
  heroImageSrc = PREMIUM_HERO_IMAGE,
  seasonalDate,
}: PremiumHeroPrototypeProps = {}) {
  const { language, isRtl } = useLanguage();
  const { hero: customHero } = useStorefrontContent();
  const merchandising = useMerchandisingSettings();
  const systemReduced = usePrefersReducedMotion();
  const reducedMotion = reducedMotionOverride ?? systemReduced;
  const copy = PREMIUM_HERO_COPY[language] || PREMIUM_HERO_COPY.en;
  const labels = FILM_LABELS[language] || FILM_LABELS.en;

  const isForcedSeason = Boolean(
    !customHero.enabled &&
      merchandising.seasonalMode &&
      merchandising.seasonalMode !== 'auto' &&
      merchandising.seasonalMode !== 'default',
  );
  const seasonal = useMemo(
    () => (customHero.enabled ? null : getSeasonalTheme(merchandising.seasonalMode, seasonalDate)),
    [customHero.enabled, merchandising.seasonalMode, seasonalDate],
  );

  const stageRef = useRef<HTMLElement | null>(null);
  const artRef = useRef<HTMLDivElement | null>(null);
  const copyRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);
  const [entered, setEntered] = useState(false);

  // Headline enters when the opening curtain lifts (or at once when there is no curtain).
  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') {
      setEntered(true);
      return;
    }
    // index.html marks <html data-opening="running"> only while the curtain is actually showing.
    if (document.documentElement.getAttribute('data-opening') !== 'running') {
      const frame = requestAnimationFrame(() => setEntered(true));
      return () => cancelAnimationFrame(frame);
    }
    const enter = () => setEntered(true);
    window.addEventListener(OPENING_LIFT_EVENT, enter, { once: true });
    const safety = window.setTimeout(enter, 3200);
    return () => {
      window.removeEventListener(OPENING_LIFT_EVENT, enter);
      window.clearTimeout(safety);
    };
  }, [reducedMotion]);

  // Lid-lift entrance (GSAP): armed before first paint so the plate never flashes,
  // played once the curtain lifts. Skipped entirely for reduced motion.
  const lidLineRef = useRef<HTMLDivElement | null>(null);
  const lidPlayedRef = useRef(false);
  const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
  useIsoLayoutEffect(() => {
    if (reducedMotion || lidPlayedRef.current) return;
    const art = artRef.current;
    armHeroLid(art, art?.querySelector<HTMLElement>('.hero-film') ?? null, lidLineRef.current);
  }, [reducedMotion]);
  useEffect(() => {
    const art = artRef.current;
    const film = art?.querySelector<HTMLElement>('.hero-film') ?? null;
    if (reducedMotion) {
      resetHeroLid(art, film, lidLineRef.current);
      return;
    }
    if (!entered || lidPlayedRef.current) return;
    lidPlayedRef.current = true;
    let cancelled = false;
    let tl: Awaited<ReturnType<typeof playHeroLid>> | null = null;
    playHeroLid(art, film, lidLineRef.current)
      .then((timeline) => {
        if (cancelled) timeline.progress(1).kill();
        else tl = timeline;
      })
      // If GSAP cannot load, show the plate at rest rather than leaving it half covered.
      .catch(() => resetHeroLid(art, film, lidLineRef.current));
    return () => {
      cancelled = true;
      tl?.progress(1).kill();
    };
  }, [entered, reducedMotion]);

  // Depth on scroll: the film sinks slower than the page and the copy dissolves upward.
  useEffect(() => {
    const art = artRef.current;
    const copyEl = copyRef.current;
    const reset = () => {
      if (art) art.style.transform = '';
      if (copyEl) {
        copyEl.style.opacity = '';
        copyEl.style.transform = '';
      }
    };
    if (reducedMotion || typeof window === 'undefined') {
      reset();
      return;
    }
    const update = () => {
      const stage = stageRef.current;
      if (!stage || !art) return;
      const rect = stage.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)));
      art.style.transform = progress > 0
        ? `translate3d(0, ${(progress * rect.height * 0.32).toFixed(1)}px, 0) scale(${(1 + progress * 0.06).toFixed(4)})`
        : '';
      if (copyEl) {
        copyEl.style.opacity = progress > 0 ? Math.max(0, 1 - progress * 1.6).toFixed(3) : '';
        copyEl.style.transform = progress > 0 ? `translate3d(0, ${(-progress * 48).toFixed(1)}px, 0)` : '';
      }
    };
    const onScroll = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    if (window.scrollY > 0) update();
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      reset();
    };
  }, [reducedMotion]);

  const scenes: HeroFilmScene[] = useMemo(() => {
    if (customHero.enabled) {
      return [
        {
          id: 'merchant',
          src: customHero.image || heroImageSrc,
          mobileSrc: customHero.mobileImage || undefined,
          width: 1440,
          height: 900,
          focus: '50% 50%',
          alt: copy.imageAlt,
          caption: '',
          path: customHero.primaryPath || '/shop',
          move: 'push',
        },
      ];
    }
    return FILM_FRAMES.map((frame, index) => ({
      id: frame.id,
      src: index === 0 ? heroImageSrc : frame.src,
      // The portrait crop belongs to the default chest photograph only.
      mobileSrc: index === 0 && heroImageSrc !== PREMIUM_HERO_IMAGE ? undefined : frame.mobileSrc,
      mobileFocus: index === 0 && heroImageSrc !== PREMIUM_HERO_IMAGE ? '64% 50%' : frame.mobileFocus,
      width: frame.width,
      height: frame.height,
      focus: frame.focus,
      alt: frame.alt[language] || frame.alt.en,
      caption: frame.caption[language] || frame.caption.en,
      path: frame.path,
      move: frame.move,
    }));
  }, [copy.imageAlt, customHero.enabled, customHero.image, customHero.mobileImage, customHero.primaryPath, heroImageSrc, language]);

  const frameKey = `${customHero.enabled}-${customHero.image}-${customHero.mobileImage}-${heroImageSrc}`;

  const headingFontClass =
    language === 'ur'
      ? 'font-urdu text-[1.85rem] sm:text-[2.6rem] lg:text-[3.2rem] leading-[1.8]'
      : language === 'ar'
        ? 'font-arabic text-[2.05rem] sm:text-[2.9rem] lg:text-[3.6rem] leading-[1.38]'
        : 'chapter-title hero-display text-[2.9rem] sm:text-[4rem] lg:text-[4.9rem] xl:text-[5.5rem] leading-[0.98]';

  const bodyFontClass =
    language === 'ur'
      ? 'font-urdu text-sm sm:text-base leading-[2.05]'
      : language === 'ar'
        ? 'font-arabic text-sm sm:text-lg leading-[1.85]'
        : 'font-sans text-[0.95rem] sm:text-[1.06rem] leading-[1.65]';

  const eyebrowText = customHero.enabled
    ? copy.eyebrow
    : isForcedSeason && seasonal
      ? pickLocalizedSeasonal(seasonal.eyebrow, language)
      : copy.eyebrow;

  const customHeadingText = [contentText(customHero.heading, language), contentText(customHero.accent, language)]
    .filter(Boolean)
    .join(' ');

  const headlineText = customHero.enabled
    ? customHeadingText || copy.headline
    : isForcedSeason && seasonal
      ? `${pickLocalizedSeasonal(seasonal.headlinePart1, language)} ${pickLocalizedSeasonal(seasonal.headlineAccent, language)}`
      : copy.headline;

  const descriptionText = customHero.enabled
    ? contentText(customHero.description, language)
    : isForcedSeason && seasonal
      ? pickLocalizedSeasonal(seasonal.description, language)
      : copy.description;

  const primaryPath = customHero.enabled
    ? customHero.primaryPath
    : isForcedSeason && seasonal
      ? seasonal.primaryCtaPath
      : '/shop/dry-fruits';
  const primaryLabel = customHero.enabled
    ? contentText(customHero.primaryLabel, language)
    : isForcedSeason && seasonal
      ? pickLocalizedSeasonal(seasonal.primaryCtaLabel, language)
      : copy.primaryCta;

  const secondaryPath = customHero.enabled
    ? customHero.secondaryPath
    : isForcedSeason && seasonal
      ? seasonal.secondaryCtaPath
      : '/gifting';
  const secondaryLabel = customHero.enabled
    ? contentText(customHero.secondaryLabel, language)
    : isForcedSeason && seasonal
      ? pickLocalizedSeasonal(seasonal.secondaryCtaLabel, language)
      : copy.secondaryCta;

  const accentSource = customHero.enabled
    ? contentText(customHero.accent, language)
    : isForcedSeason && seasonal
      ? pickLocalizedSeasonal(seasonal.headlineAccent, language)
      : copy.headlineAccent;
  const accentText = accentSource && headlineText.endsWith(accentSource) ? accentSource : '';
  const headlineMain = accentText ? headlineText.slice(0, headlineText.length - accentText.length).trimEnd() : headlineText;

  // Word masks read beautifully in Latin type; Nastaliq and Naskh rise as a whole line instead.
  const words = language === 'en' ? headlineText.split(/\s+/).filter(Boolean) : null;
  const accentWordCount = accentText ? accentText.split(/\s+/).filter(Boolean).length : 0;

  return (
    <div data-editorial-scroll-hero="true" className="relative w-full bg-[#031D18]">
      <section
        ref={stageRef}
        dir={isRtl ? 'rtl' : 'ltr'}
        aria-labelledby="premium-hero-heading"
        data-testid="premium-hero-prototype"
        data-reveal-phase="open"
        data-season={seasonal?.id || 'default'}
        className={`heritage-hero premium-hero-stage relative w-full overflow-hidden bg-[#031D18] text-[#FDFBF7] h-[calc(100svh-88px-6.5rem-env(safe-area-inset-bottom))] min-h-[488px] max-h-[980px] md:h-[calc(100svh-143px-6.5rem-env(safe-area-inset-bottom))] md:min-h-[520px] lg:h-[calc(100svh-129px)] xl:h-[calc(100svh-185px)] xl:min-h-[600px] ${
          entered ? 'hero-entered' : ''
        }`}
      >
        {/* Film plate (moves with scroll depth) + its bottom rail */}
        <HeroFilm
          scenes={scenes}
          reducedMotion={reducedMotion}
          labels={labels}
          frameKey={frameKey}
          hold={!entered}
          plateRef={artRef}
          plateClassName="table-hero-art absolute inset-0 will-change-transform"
          renderControls={(controls, caption) => (
            <FilmBar controls={controls} caption={caption} pillars={customHero.enabled ? null : copy.pillars} />
          )}
        />
        {/* Legibility scrims and grain (decorative, fixed to the frame) */}
        <div aria-hidden="true" className="hero-scrim pointer-events-none absolute inset-0 z-[4]" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[4] ltr:bg-[linear-gradient(90deg,rgba(2,22,18,0.62)_0%,rgba(2,22,18,0.16)_46%,rgba(2,22,18,0)_70%)] rtl:bg-[linear-gradient(270deg,rgba(2,22,18,0.8)_0%,rgba(2,22,18,0.44)_38%,rgba(2,22,18,0.08)_62%,rgba(2,22,18,0)_74%)]"
        />
        <div aria-hidden="true" className="hero-grain pointer-events-none absolute inset-0 z-[5] opacity-[0.07] mix-blend-overlay" />
        <div ref={lidLineRef} aria-hidden="true" className="hero-lid-line pointer-events-none absolute inset-x-0 z-[6] h-px opacity-0" />

        {/* Copy */}
        <div className="pointer-events-none relative z-10 flex h-full flex-col justify-end">
          <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
            <div ref={copyRef} className="heritage-hero-content pointer-events-auto max-w-[44rem] pb-[84px] sm:pb-[104px]">
              <div className="hero-eyebrow hero-fade mb-4 flex items-center gap-3" style={{ ['--fade-delay' as string]: '80ms' }}>
                <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4C783]/45 bg-[#042821]/55 p-1.5 backdrop-blur-[2px]">
                  <AllBarkaCrestVector />
                </span>
                <p dir="auto" className={`text-[#E4C783] ${language === 'en' ? 'text-[11px] font-semibold uppercase tracking-[0.2em]' : 'text-[13px] font-medium'}`}>
                  {eyebrowText}
                </p>
              </div>

              <h1
                id="premium-hero-heading"
                lang={language}
                dir="auto"
                className={`heritage-hero-title text-[#FDFBF7] [text-wrap:balance] ${headingFontClass} ${words ? '' : 'hero-fade'}`}
                style={words ? undefined : { ['--fade-delay' as string]: '160ms' }}
              >
                {words
                  ? words.map((word, index) => (
                      <React.Fragment key={`${word}-${index}`}>
                        <span className={`hero-word${index >= words.length - accentWordCount ? ' hero-accent' : ''}`}>
                          <span style={{ ['--word-delay' as string]: `${140 + index * 70}ms` }}>{word}</span>
                        </span>
                        {index < words.length - 1 ? ' ' : null}
                      </React.Fragment>
                    ))
                  : accentText
                    ? <>{headlineMain} <span className="hero-accent">{accentText}</span></>
                    : headlineText}
              </h1>

              {descriptionText && (
                <p
                  dir="auto"
                  className={`heritage-hero-description hero-fade mt-4 sm:mt-6 max-w-[34rem] text-[#F2ECE2]/88 max-sm:line-clamp-3 ${bodyFontClass}`}
                  style={{ ['--fade-delay' as string]: '520ms' }}
                >
                  {descriptionText}
                </p>
              )}

              <div
                className="hero-fade mt-6 sm:mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4"
                style={{ ['--fade-delay' as string]: '680ms' }}
              >
                <Link
                  to={primaryPath}
                  className="table-hero-primary hero-cta-primary ab-sheen group focus-visible:outline-2 focus-visible:outline-offset-[5px] focus-visible:outline-[#FDFBF7]"
                >
                  <span dir="auto">{primaryLabel}</span>
                  <ArrowRight size={17} strokeWidth={1.6} aria-hidden="true" className="hero-cta-arrow rtl:-scale-x-100" />
                </Link>
                <Link
                  to={secondaryPath}
                  className="table-hero-secondary hero-cta-glass focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#E4C783]"
                >
                  <span dir="auto">{secondaryLabel}</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

interface FilmBarProps {
  controls: React.ReactNode;
  caption: React.ReactNode;
  pillars: readonly [string, string, string] | null;
}

/** The hero's bottom rail: scene ticks + what is on screen (shoppable) + house facts. */
function FilmBar({ controls, caption, pillars }: FilmBarProps) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[11]">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
        {/* Phones keep the caption clear of the floating concierge button (bottom-end corner). */}
        <div className="pointer-events-auto flex min-h-[56px] items-center gap-3 border-t border-[#E4C783]/20 py-1.5 pe-[72px] sm:gap-5 sm:pe-0">
          {controls}
          {/* Phones show the scene ticks and pause only; the caption needs more room than a 390px bar has. */}
          <div className="hidden min-w-0 flex-1 sm:block">{caption}</div>
          {pillars && (
            <ul aria-label="House provenance" className="hidden lg:flex items-center gap-5 text-[12.5px] text-[#F2ECE2]/75">
              {pillars.map((pillar, index) => (
                <li key={pillar} data-hero-callout={index + 1} className="flex items-center gap-5">
                  {index > 0 && <span aria-hidden="true" className="h-3 w-px bg-[#E4C783]/35" />}
                  <span dir="auto">{pillar}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
