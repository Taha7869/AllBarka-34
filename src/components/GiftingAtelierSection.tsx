import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GiftLuckInline } from './GiftLuckWidget';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useLanguage, type LanguageCode } from '../contexts/LanguageContext';
import { useMerchandisingSettings } from '../contexts/MerchandisingContext';
import { DEFAULT_MERCHANDISING } from '../config/merchandising';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import type { MerchandisingSettings } from '../types';
import MehrabFrame from './home/MehrabFrame';

const OCCASION_IMAGES = '/images/occasions-20261130';

/** One real product photograph per occasion (4:5 stage crop + small thumbnail for phones). */
const OCCASION_PHOTOS: Record<string, { alt: { en: string; ur: string; ar: string } }> = {
  wedding: {
    alt: {
      en: 'Ivory AllBarka wedding box with an emerald ribbon beside an open emerald box of nuts and dates',
      ur: 'سبز ربن والا کریم رنگ کا البرکہ شادی کا باکس اور میوے و کھجوروں سے بھرا کھلا سبز باکس',
      ar: 'علبة زفاف عاجية من البركة بشريط زمردي بجانب علبة زمردية مفتوحة من المكسرات والتمور',
    },
  },
  umrah: {
    alt: {
      en: 'Open emerald AllBarka box of dates with a honey jar and an AllBarka card',
      ur: 'کھجوروں سے بھرا کھلا سبز البرکہ باکس، شہد کا جار اور البرکہ کارڈ',
      ar: 'علبة البركة الزمردية المفتوحة بالتمور مع مرطبان عسل وبطاقة البركة',
    },
  },
  ramadan: {
    alt: {
      en: 'Open emerald AllBarka iftar box of dates beside a lantern, honey jar and cups of tea',
      ur: 'کھجوروں سے بھرا کھلا سبز البرکہ افطار باکس، ساتھ لالٹین، شہد کا جار اور چائے کے کپ',
      ar: 'علبة إفطار البركة الزمردية المفتوحة بالتمور بجانب فانوس ومرطبان عسل وأكواب شاي',
    },
  },
  birth: {
    alt: {
      en: 'Open emerald AllBarka box of cashews, almonds and figs beside a jar of desi ghee and a ribboned card',
      ur: 'کاجو، بادام اور انجیر سے بھرا کھلا سبز البرکہ باکس، ساتھ دیسی گھی کا جار اور ربن والا کارڈ',
      ar: 'علبة البركة الزمردية المفتوحة بالكاجو واللوز والتين بجانب مرطبان سمن بلدي وبطاقة بشريط',
    },
  },
  corporate: {
    alt: {
      en: 'Ivory and emerald AllBarka corporate gift boxes, one open with a pouch, jar, oil bottle and nuts',
      ur: 'کارپوریٹ تحائف کے کریم اور سبز البرکہ باکس، ایک کھلے باکس میں پاؤچ، جار، تیل کی بوتل اور میوے',
      ar: 'علب هدايا الشركات من البركة بالعاجي والزمردي، إحداها مفتوحة بكيس ومرطبان وزجاجة زيت ومكسرات',
    },
  },
  atelier: {
    alt: {
      en: 'Closed emerald AllBarka gift box with gold crest, champagne satin ribbon and an Eid Mubarak card',
      ur: 'البرکہ کا سبز گفٹ باکس، سنہری مہر، ربن اور عید مبارک کارڈ کے ساتھ',
      ar: 'صندوق هدايا البركة الزمردي بشعار ذهبي وشريط ساتان وبطاقة عيد مبارك',
    },
  },
};

function occasionPhoto(tag: string) {
  const key = OCCASION_PHOTOS[tag] ? tag : 'atelier';
  return { key, src: `${OCCASION_IMAGES}/${key}.webp`, thumb: `${OCCASION_IMAGES}/${key}-thumb.webp`, alt: OCCASION_PHOTOS[key].alt };
}

const DEFAULT_OCCASION_META: Record<
  string,
  { title: { en: string; ur: string; ar: string }; sub: { en: string; ur: string; ar: string }; path: string }
> = {
  wedding: {
    title: { en: 'Wedding & Nikkah', ur: 'شادی و نکاح', ar: 'عقد القران والزفاف' },
    sub: { en: 'Traditional bid boxes & wedding favors', ur: 'روایتی بِد باکسز اور شادی فیورز', ar: 'صناديق وتوزيعات الأفراح التقليدية' },
    path: '/shop/celebration-boxes?occasion=wedding',
  },
  umrah: {
    title: { en: 'Umrah & Hajj Tabarruk', ur: 'عمرہ و حج تبرک', ar: 'تبرك العمرة والحج' },
    sub: { en: 'Gift-ready date & dry-fruit return sets', ur: 'کھجور اور میوہ جات کے تبرک سیٹس', ar: 'أطقم تبرك جاهزة بالتمور والمكسرات' },
    path: '/shop/celebration-boxes?occasion=umrah',
  },
  ramadan: {
    title: { en: 'Ramadan & Eid', ur: 'رمضان اور عید', ar: 'رمضان والعيد' },
    sub: { en: 'Iftar date chests & silk-ribboned Eid hampers', ur: 'افطار کھجور باکسز اور ربن والے عید ہیمپرز', ar: 'صناديق تمور الإفطار وسلال العيد بالشرائط' },
    path: '/shop/celebration-boxes?occasion=ramadan',
  },
  birth: {
    title: { en: 'Birth & Aqeeqah', ur: 'ولادت و عقیقہ', ar: 'المولود والعقيقة' },
    sub: { en: 'Keepsake announcement boxes & traditional panjeeri', ur: 'خوشخبری باکسز اور روایتی پنجیری', ar: 'صناديق التهنئة بالمولود والبنجيري التقليدي' },
    path: '/shop/celebration-boxes?occasion=birth',
  },
  corporate: {
    title: { en: 'Corporate & Bespoke', ur: 'کارپوریٹ اور کسٹم آرڈرز', ar: 'هدايا الشركات والطلبات الخاصة' },
    sub: { en: 'Branded executive hampers & bulk nationwide dispatch', ur: 'ایگزیکٹو ہیمپرز اور بلک ترسیل', ar: 'سلال تنفيذية بشعار شركتكم وشحن لكل المدن' },
    path: '/wholesale',
  },
};

const ATELIER_COPY: Record<
  LanguageCode,
  {
    eyebrow: string;
    heading: string;
    lead: string;
    imageAlt: string;
    plannerCta: string;
    occasionsCta: string;
    pillsLabel: string;
  }
> = {
  en: {
    eyebrow: 'The gifting atelier',
    heading: 'Dressed for every milestone.',
    lead: 'From Nikkah bid boxes to ribboned Eid hampers and corporate chests — custom-packed in Lahore with printed cards and nationwide care.',
    imageAlt: 'Closed deep-emerald AllBarka gift box embossed with gold crest, tied in a champagne-gold satin ribbon with an Eid Mubarak cotton card on travertine stone',
    plannerCta: 'Open Gift Finder & Hamper Builder',
    occasionsCta: 'Explore Occasions Hub',
    pillsLabel: 'Choose an occasion',
  },
  ur: {
    eyebrow: 'گفٹنگ ایٹیلیئر',
    heading: 'ہر خاص موقع کے لیے باوقار تحائف۔',
    lead: 'نکاح بِد باکسز سے لے کر عید کے ربن والے ہیمپرز اور کارپوریٹ تحائف تک — لاہور میں پرنٹڈ کارڈز کے ساتھ تیار۔',
    imageAlt: 'البرکہ کا سنہری مہر اور ربن والا عید مبارک گفٹ باکس کارڈ کے ساتھ',
    plannerCta: 'گفٹ فائنڈر اور ہیمپر بلڈر کھولیں',
    occasionsCta: 'مناسبات کا صفحہ دیکھیں',
    pillsLabel: 'موقع منتخب کریں',
  },
  ar: {
    eyebrow: 'دار الإهداء والمناسبات',
    heading: 'تجهيز راقٍ لكل مناسبة سعيدة.',
    lead: 'من صناديق النكاح إلى سلال العيد المزينة بالشرائط وهدايا الشركات — تُجهَّز بعناية في لاهور مع بطاقات إهداء مخصصة.',
    imageAlt: 'صندوق هدايا البركة الزمردي المغلق بشعار ذهبي وشريط ساتان وبطاقة عيد مبارك على الترافرتين',
    plannerCta: 'افتح باحث الهدايا ومصمم السلال',
    occasionsCta: 'تصفح جميع المناسبات',
    pillsLabel: 'اختر المناسبة',
  },
};

export interface GiftingAtelierSectionProps {
  settings?: MerchandisingSettings;
}

export default function GiftingAtelierSection({
  settings: propSettings,
}: GiftingAtelierSectionProps = {}) {
  const { language, isRtl } = useLanguage();
  const contextSettings = useMerchandisingSettings();
  const activeSettings = propSettings || contextSettings || DEFAULT_MERCHANDISING;
  const copy = ATELIER_COPY[language] || ATELIER_COPY.en;
  const reducedMotion = usePrefersReducedMotion();

  const occasions = useMemo(() => {
    const raw =
      Array.isArray(activeSettings.occasions) && activeSettings.occasions.length > 0
        ? activeSettings.occasions
        : DEFAULT_MERCHANDISING.occasions;

    return raw
      .filter((occ) => occ.visible !== false)
      .map((occ, index) => {
        const meta = DEFAULT_OCCASION_META[occ.tag];
        const title =
          language === 'ur'
            ? occ.title_ur || meta?.title.ur || occ.title_en
            : language === 'ar'
              ? meta?.title.ar || occ.title_en
              : occ.title_en || meta?.title.en || occ.tag;
        const subtitle = meta ? meta.sub[language] || meta.sub.en : '';
        const photo = occasionPhoto(occ.tag);
        return {
          id: `${occ.tag}-${index}`,
          title,
          subtitle,
          path: occ.slug || meta?.path || `/occasions?occasion=${occ.tag}`,
          photo,
        };
      });
  }, [activeSettings.occasions, language]);

  const [active, setActive] = useState(0);
  const current = Math.min(active, Math.max(0, occasions.length - 1));
  // Several occasions can share a photograph (e.g. two wedding tiers); the stage keeps one layer per photo.
  const photos = useMemo(() => {
    const seen = new Map<string, ReturnType<typeof occasionPhoto>>();
    for (const occ of occasions) if (!seen.has(occ.photo.key)) seen.set(occ.photo.key, occ.photo);
    if (seen.size === 0) seen.set('atelier', occasionPhoto('atelier'));
    return [...seen.values()];
  }, [occasions]);
  const activeKey = occasions[current]?.photo.key || photos[0]?.key;
  const activeTitle = occasions[current]?.title || '';

  // Phones/tablets: the arch photo stays pinned while the rows scroll beneath it,
  // and follows whichever row is crossing the middle of the screen.
  const listRef = useRef<HTMLUListElement | null>(null);
  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const narrow = window.matchMedia?.('(max-width: 1023px)');
    if (!narrow?.matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((entry) => entry.isIntersecting);
        const index = Number((hit?.target as HTMLElement | undefined)?.dataset.occasionIndex);
        if (Number.isFinite(index)) setActive(index);
      },
      { rootMargin: '-58% 0px -36% 0px', threshold: 0 },
    );
    list.querySelectorAll('[data-occasion-index]').forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [occasions.length]);

  const headingClass =
    language === 'ur'
      ? 'font-urdu text-[1.7rem] sm:text-[2.2rem] lg:text-[2.6rem] leading-[1.9]'
      : language === 'ar'
        ? 'font-arabic text-[1.9rem] sm:text-[2.4rem] lg:text-[2.9rem] leading-[1.45]'
        : 'chapter-title text-[2.15rem] sm:text-[2.8rem] lg:text-[3.35rem]';
  const rowTitleClass =
    language === 'ur'
      ? 'font-urdu text-[1.15rem] sm:text-[1.3rem] leading-[1.9]'
      : language === 'ar'
        ? 'font-arabic text-[1.25rem] sm:text-[1.4rem] leading-[1.5]'
        : 'chapter-title text-[1.35rem] sm:text-[1.6rem] lg:text-[1.75rem]';

  return (
    <section
      id="gift-for-occasion"
      dir={isRtl ? 'rtl' : 'ltr'}
      aria-labelledby="gifting-atelier-heading"
      data-testid="gifting-atelier-section"
      className="occasion-stage-section w-full bg-[var(--color-base,#FDFBF7)] py-14 sm:py-20 text-[var(--color-text-primary,#29231D)]"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="table-gift-editorial atelier-editorial-split grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-14">
          {/* The stage: one photograph per occasion, changed by hovering or focusing a row. */}
          <div className="occasion-pin sticky top-[56px] z-[3] -mx-5 bg-[var(--color-base,#FDFBF7)] px-5 pt-2 pb-3 lg:pt-0 sm:-mx-8 sm:px-8 lg:z-auto lg:col-span-5 lg:top-[140px] lg:mx-0 lg:bg-transparent lg:px-0 lg:pb-0">
            <MehrabFrame width={4} height={5} compact={{ width: 16, height: 10 }} lineInset={0.035} className="w-full bg-[#0A2A23]">
              {photos.map((photo) => {
                const shown = photo.key === activeKey;
                return (
                  <img
                    key={photo.key}
                    src={photo.src}
                    alt={shown ? photo.alt[language] || photo.alt.en : ''}
                    aria-hidden={shown ? undefined : true}
                    width={819}
                    height={1024}
                    loading="lazy"
                    decoding="async"
                    className="occasion-photo absolute inset-0 h-full w-full object-cover"
                    style={{
                      opacity: shown ? 1 : 0,
                      transform: shown || reducedMotion ? 'none' : 'scale(1.06)',
                    }}
                  />
                );
              })}
              <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_top,rgba(2,22,18,0.72)_0%,rgba(2,22,18,0.08)_42%,rgba(2,22,18,0)_60%)]" />
              <p aria-hidden="true" dir="auto" key={activeKey} className="occasion-caption absolute inset-x-0 bottom-0 px-6 pb-6 text-[13px] font-medium text-[#F2ECE2]/90 sm:px-7 sm:pb-7">
                {activeTitle}
              </p>
            </MehrabFrame>
            <div role="group" aria-label={copy.pillsLabel} className="occasion-pills -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:hidden">
              {occasions.map((occ, index) => (
                <button
                  key={occ.id}
                  type="button"
                  aria-pressed={index === current}
                  onClick={() => setActive(index)}
                  className="occasion-pill shrink-0 rounded-full border px-4 text-[13px] font-medium transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7982F]"
                >
                  <span dir="auto">{occ.title}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <h2
              id="gifting-atelier-heading"
              lang={language}
              dir="auto"
              className={`text-[var(--color-text-primary,#29231D)] [text-wrap:balance] ${headingClass}`}
            >
              {copy.heading}
            </h2>
            <p dir="auto" className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--color-text-secondary,#635B52)]">
              {copy.lead}
            </p>

            <ul ref={listRef} className="mt-8 border-t border-[var(--color-border,#E5DED3)]">
              {occasions.map((occ, index) => {
                const isActive = index === current;
                return (
                  <li key={occ.id} data-occasion-index={index} className="border-b border-[var(--color-border,#E5DED3)]">
                    <Link
                      to={occ.path}
                      data-active={isActive ? 'true' : 'false'}
                      onMouseEnter={() => setActive(index)}
                      onFocus={() => setActive(index)}
                      className="occasion-row group relative flex min-h-[72px] items-center gap-4 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7982F] sm:min-h-[84px]"
                    >
                      <span className="min-w-0 flex-1">
                        <span
                          lang={language}
                          dir="auto"
                          className={`block text-[var(--color-text-primary,#29231D)] transition-colors duration-300 group-hover:text-[var(--color-accent-text,#806326)] ${rowTitleClass}`}
                        >
                          {occ.title}
                        </span>
                        {occ.subtitle && (
                          <span dir="auto" className="mt-1 block text-[13px] leading-snug text-[var(--color-text-secondary,#635B52)]">
                            {occ.subtitle}
                          </span>
                        )}
                      </span>
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--color-border,#E5DED3)] text-[var(--color-accent-text,#806326)] transition-colors duration-300 group-hover:border-[#C7982F] group-hover:bg-[#C7982F] group-hover:text-[#1A150B] group-data-[active=true]:border-[#C7982F]"
                      >
                        <ArrowUpRight size={16} className="rtl:-scale-x-100" />
                      </span>
                      <span aria-hidden="true" className="occasion-row-mark absolute inset-x-0 -bottom-px h-px bg-[#C7982F]" />
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
              <Link
                to="/gifting"
                className="ab-sheen inline-flex min-h-[52px] items-center justify-center rounded-[3px] bg-[#042821] px-7 text-[15px] font-semibold text-[#FDFBF7] transition-colors hover:bg-[#0A3B30] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#C7982F] dark:bg-[#C7982F] dark:text-[#1A150B] dark:hover:bg-[#D6AC48]"
              >
                <span dir="auto">{copy.plannerCta}</span>
              </Link>
              <Link
                to="/occasions"
                className="inline-flex min-h-[44px] items-center justify-center text-[15px] font-medium text-[var(--color-text-primary,#29231D)] underline decoration-[#C7982F]/60 underline-offset-[6px] transition-colors hover:decoration-[#C7982F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C7982F] sm:justify-start"
              >
                <span dir="auto">{copy.occasionsCta}</span>
              </Link>
            </div>
            {/* Phones, tablets and laptops: the "Try your luck" gift box lives here instead of floating over text. */}
            <GiftLuckInline />
          </div>
        </div>
      </div>
    </section>
  );
}
