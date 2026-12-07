import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage, type LanguageCode } from '../contexts/LanguageContext';
import { useMerchandisingSettings } from '../contexts/MerchandisingContext';
import { useCatalogProducts } from '../contexts/CatalogContext';
import { DEFAULT_MERCHANDISING } from '../config/merchandising';
import { canonicalCollectionKey, getEquivalentCollectionIds, productMatchesCategory } from '../config/categories';
import { SECTION_COVERS } from '../config/sectionCovers';
import { getSeasonalTheme } from '../lib/seasonalHomepage';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { AllBarkaCrestVector } from './AllBarkaLogo';
import PhotoTapHint from './home/PhotoTapHint';
import type { MerchandisingSettings } from '../types';
import { srcSetFor } from '../lib/responsiveImage';

interface CuratedTile {
  id: string;
  canonicalKey: string;
  title: { en: string; ur: string; ar: string };
  subtitle: { en: string; ur: string; ar: string };
  image: string;
  alt: { en: string; ur: string; ar: string };
  link: string;
  badge?: string;
}

/** The pantry shelves, in default order. Shelves with no products in the live catalogue are skipped. */
const CURATED_TILES: CuratedTile[] = [
  {
    id: 'dates',
    canonicalKey: 'dates',
    title: { en: 'Dates Reserve', ur: 'منتخب کھجوریں', ar: 'مختارات التمور' },
    subtitle: { en: 'Medjool, Ajwa & Kalmi harvests', ur: 'مجدول، عجوہ اور قلمی کھجوریں', ar: 'تمور المجدول والعجوة والقلمي' },
    image: '/images/catalog-intake-20261110/dates-dark-long.webp',
    alt: {
      en: 'Long slender dark brown Kalmi dates in a speckled ceramic bowl on travertine stone beside deep emerald linen',
      ur: 'تراورتین پتھر پر مٹی کے پیالے میں لمبی گہری بھوری قلمی کھجوریں اور سبز کپڑا',
      ar: 'تمور قلمي طويلة داكنة في وعاء خزفي على حجر الترافرتين بجانب قماش زمردي',
    },
    link: '/shop/dates',
  },
  {
    id: 'dry-fruits',
    canonicalKey: 'dry-fruits',
    title: { en: 'Dry Fruits & Hampers', ur: 'خشک میوہ جات اور ہیمپرز', ar: 'المكسرات وسلال الضيافة' },
    subtitle: { en: 'Pistachios, walnuts, almonds & cashews', ur: 'پستہ، اخروٹ، بادام اور کاجو', ar: 'فستق وجوز ولوز وكاجو منتقى' },
    image: '/images/drafts-premium-20261122/04-dry-fruit-hamper-top.webp',
    alt: {
      en: 'Top-down view of an open four-compartment AllBarka dry-fruit hamper filled with pistachios, walnuts, almonds, cashews, dates and figs',
      ur: 'البرکہ کے چار خانوں والے خشک میوہ ہیمپر کا اوپری منظر جس میں پستہ، اخروٹ، بادام، کاجو، کھجور اور انجیر ہیں',
      ar: 'منظر علوي لصندوق مكسرات البركة بأربعة أقسام مليئة بالفستق والجوز واللوز والكاجو والتمور والتين',
    },
    link: '/shop/dry-fruits',
  },
  {
    id: 'herbs-spices',
    canonicalKey: 'herbs-spices',
    title: { en: 'Saffron & Pantry Spices', ur: 'زعفران اور خالص مصالحہ جات', ar: 'الزعفران والتوابل المختارة' },
    subtitle: { en: 'Grade-A Sargol saffron & whole spices', ur: 'اعلیٰ درجہ سرگول زعفران اور ثابت مصالحے', ar: 'زعفران سرغول فاخر وتوابل كاملة' },
    image: '/images/drafts-premium-20261122/02-saffron-jar-closeup.webp',
    alt: {
      en: 'Glass apothecary jar of crimson Grade-A Sargol saffron labelled with the gold AllBarka crest on warm travertine stone',
      ur: 'شیشے کی شیشی میں سرخ سرگول زعفران جس پر البرکہ کا سنہری نشان ہے',
      ar: 'عبوة زجاجية من زعفران سرغول الأحمر تحمل شعار البركة الذهبي على حجر الترافرتين',
    },
    link: '/shop/herbs-spices',
  },
  {
    id: 'essentials',
    canonicalKey: 'essentials',
    title: { en: 'Raw Honey & Desi Essentials', ur: 'خالص شہد اور دیسی پیداوار', ar: 'العسل الخام والأساسيات التقليدية' },
    subtitle: { en: 'Unfiltered honey, desi ghee & panjeeri', ur: 'خالص شہد، دیسی گھی اور پنجیری', ar: 'عسل غير مفلتر وسمن بلدي وبنجيري' },
    image: '/images/drafts-premium-20261122/03-honey-bottle.webp',
    alt: {
      en: 'Faceted clear glass jar of amber raw honey sealed with the AllBarka gold crest label beside raw honeycomb on travertine stone',
      ur: 'شیشے کے مرتبان میں خالص شہد جس پر البرکہ کی سنہری مہر اور لیبل ہے',
      ar: 'مرطبان زجاجي من العسل الخام يحمل ملصق البركة الذهبي بجانب شمع العسل على الترافرتين',
    },
    link: '/shop/essentials',
  },
  {
    id: 'celebration-boxes',
    canonicalKey: 'celebration-boxes',
    title: { en: 'Celebration & Bid Boxes', ur: 'شادی و تقاریب بِد باکسز', ar: 'صناديق الأفراح والتوزيعات' },
    subtitle: { en: 'Nikkah favors, Umrah tabarruk & tins', ur: 'نکاح فیورز، عمرہ تبرک اور ٹن باکسز', ar: 'توزيعات النكاح وتبرك العمرة والعلب المعدنية' },
    image: SECTION_COVERS['celebration-boxes'].src800 || SECTION_COVERS['celebration-boxes'].src,
    alt: {
      en: 'AllBarka ornate celebration and wedding bid boxes arranged on warm travertine stone',
      ur: 'البرکہ کے شادی اور تقاریب کے بِد باکسز',
      ar: 'صناديق توزيعات الأفراح والمناسبات من البركة',
    },
    link: '/shop/celebration-boxes',
  },
  {
    id: 'oils',
    canonicalKey: 'oils',
    title: { en: 'Cold-Pressed Oils', ur: 'کولڈ پریسڈ خالص تیل', ar: 'الزيوت المعصورة على البارد' },
    subtitle: { en: 'Small-batch almond, walnut & black seed', ur: 'بادام، اخروٹ اور کلونجی کا خالص تیل', ar: 'زيت اللوز والجوز والحبة السوداء بكميات صغيرة' },
    image: SECTION_COVERS.oils.src800 || SECTION_COVERS.oils.src,
    alt: {
      en: 'Small-batch cold-pressed oil bottles from AllBarka on warm stone',
      ur: 'البرکہ کے کولڈ پریسڈ خالص تیل کی بوتلیں',
      ar: 'زجاجات الزيوت المعصورة على البارد من البركة',
    },
    link: '/shop/oils',
  },
  {
    id: 'seeds-snacks',
    canonicalKey: 'seeds-snacks',
    title: { en: 'Snacks & Seeds', ur: 'اسنیکس اور بیج', ar: 'وجبات خفيفة وبذور' },
    subtitle: { en: 'Pumpkin & chia seeds, nimko and roasted chanay', ur: 'کدو اور چیا کے بیج، نمکو اور بھنے چنے', ar: 'بذور اليقطين والشيا والنمكو والحمص المحمص' },
    image: SECTION_COVERS['snacks-seeds'].src800 || SECTION_COVERS['snacks-seeds'].src,
    alt: {
      en: 'Roasted seeds and tea-time snacks from the AllBarka pantry on warm stone',
      ur: 'البرکہ پینٹری کے بھنے بیج اور چائے کے ساتھ اسنیکس',
      ar: 'بذور محمصة ووجبات خفيفة من مؤونة البركة',
    },
    link: '/shop/seeds-snacks',
  },
  {
    id: 'murabba-jaat',
    canonicalKey: 'murabba-jaat',
    title: { en: 'Murabba Jaat', ur: 'مربہ جات', ar: 'المربيات التقليدية' },
    subtitle: { en: 'Amla, apple, carrot and gulkand preserves', ur: 'آملہ، سیب، گاجر اور گلقند کے مربے', ar: 'مربى الأملا والتفاح والجزر والجلقند' },
    image: SECTION_COVERS['murabba-jaat'].src800 || SECTION_COVERS['murabba-jaat'].src,
    alt: {
      en: 'Jars of traditional murabba preserves from the AllBarka pantry',
      ur: 'البرکہ پینٹری کے روایتی مربوں کے مرتبان',
      ar: 'برطمانات مربى تقليدي من مؤونة البركة',
    },
    link: '/shop/murabba-jaat',
  },
  {
    id: 'herbal-teas',
    canonicalKey: 'herbal-teas',
    title: { en: 'Chai & Kahwa', ur: 'چائے اور قہوہ', ar: 'الشاي والقهوة الخضراء' },
    subtitle: { en: 'Chai patti, green tea and Kashmiri kahwa', ur: 'چائے پتی، سبز چائے اور کشمیری قہوہ', ar: 'شاي أسود وشاي أخضر وقهوة كشميرية' },
    image: SECTION_COVERS['herbal-teas'].src800 || SECTION_COVERS['herbal-teas'].src,
    alt: {
      en: 'Loose chai and kahwa leaves from the AllBarka pantry',
      ur: 'البرکہ پینٹری کی کھلی چائے اور قہوہ',
      ar: 'أوراق شاي وقهوة من مؤونة البركة',
    },
    link: '/shop/herbal-teas',
  },
  {
    id: 'saunf',
    canonicalKey: 'saunf',
    title: { en: 'Saunf & Mukhwas', ur: 'سونف اور مکھواس', ar: 'الشمر ومعطرات الفم' },
    subtitle: { en: 'Plain fennel and after-meal mixes', ur: 'سادہ سونف اور کھانے کے بعد کے مکس', ar: 'شمر سادة وخلطات ما بعد الطعام' },
    image: SECTION_COVERS.saunf.src800 || SECTION_COVERS.saunf.src,
    alt: {
      en: 'Fennel and after-meal mixes from the AllBarka pantry',
      ur: 'البرکہ پینٹری کی سونف اور مکھواس',
      ar: 'الشمر وخلطات ما بعد الطعام من مؤونة البركة',
    },
    link: '/shop/saunf',
  },
  {
    id: 'bundles',
    canonicalKey: 'bundles',
    title: { en: 'Pantry Bundles', ur: 'پینٹری بنڈلز', ar: 'باقات المؤونة' },
    subtitle: { en: 'Three or four staples, packed as one box', ur: 'تین یا چار چیزیں، ایک ہی باکس میں', ar: 'ثلاثة أو أربعة أصناف في علبة واحدة' },
    image: SECTION_COVERS.bundles.src800 || SECTION_COVERS.bundles.src,
    alt: {
      en: 'AllBarka pantry bundles with separately sealed staples',
      ur: 'البرکہ کے پینٹری بنڈلز، ہر چیز الگ سیل شدہ',
      ar: 'باقات مؤونة البركة بأصناف مغلقة كل على حدة',
    },
    link: '/shop/bundles',
  },
  {
    id: 'gift-boxes',
    canonicalKey: 'gifts',
    title: { en: 'Gift Boxes & Hampers', ur: 'گفٹ باکسز اور ہیمپرز', ar: 'صناديق الهدايا والسلال' },
    subtitle: { en: 'Ribbon-tied hampers and presentation boxes', ur: 'ربن سے سجے ہیمپرز اور پریزنٹیشن باکسز', ar: 'سلال مزينة بالشرائط وصناديق تقديم' },
    image: SECTION_COVERS['gift-boxes'].src800 || SECTION_COVERS['gift-boxes'].src,
    alt: {
      en: 'AllBarka ribbon-tied gift hampers and presentation boxes',
      ur: 'البرکہ کے ربن سے سجے گفٹ ہیمپرز اور باکسز',
      ar: 'سلال وصناديق هدايا البركة المزينة بالشرائط',
    },
    link: '/gifting',
  },
];

interface SectionCopy {
  heading: string;
  description: string;
  exploreAll: string;
  shelves: string;
  previous: string;
  next: string;
  wholeTitle: string;
  wholeSubtitle: string;
  count: (n: number) => string;
}

const SECTION_COPY: Record<LanguageCode, SectionCopy> = {
  en: {
    heading: 'The AllBarka pantry, shelf by shelf.',
    description: 'Dates, mountain nuts, saffron, honey, oils and celebration boxes. Every shelf is graded and packed in Lahore.',
    exploreAll: 'Explore all collections',
    shelves: 'Pantry shelves',
    previous: 'Previous shelf',
    next: 'Next shelf',
    wholeTitle: 'The whole pantry',
    wholeSubtitle: 'Every shelf in one place',
    count: (n) => `${n} ${n === 1 ? 'item' : 'items'}`,
  },
  ur: {
    heading: 'البرکہ کی پینٹری، شیلف بہ شیلف۔',
    description: 'کھجوریں، پہاڑی میوے، زعفران، شہد، تیل اور تقریباتی باکسز۔ ہر شیلف لاہور میں چھانٹی اور پیک ہوتی ہے۔',
    exploreAll: 'تمام کلیکشن دیکھیں',
    shelves: 'پینٹری شیلفیں',
    previous: 'پچھلی شیلف',
    next: 'اگلی شیلف',
    wholeTitle: 'پوری پینٹری',
    wholeSubtitle: 'تمام شیلفیں ایک جگہ',
    count: (n) => `${n} ${n === 1 ? 'شے' : 'اشیاء'}`,
  },
  ar: {
    heading: 'مؤونة البركة، رفًّا رفًّا.',
    description: 'تمور ومكسرات جبلية وزعفران وعسل وزيوت وصناديق للمناسبات. كل رف يُفرز ويُعبأ في لاهور.',
    exploreAll: 'استكشف جميع التشكيلات',
    shelves: 'رفوف المؤونة',
    previous: 'الرف السابق',
    next: 'الرف التالي',
    wholeTitle: 'المؤونة كاملة',
    wholeSubtitle: 'كل الرفوف في مكان واحد',
    count: (n) => (n === 1 ? 'منتج واحد' : n === 2 ? 'منتجان' : n <= 10 ? `${n} منتجات` : `${n} منتجًا`),
  },
};

/** Desktop pointers get the pinned gallery; touch and small screens get a native swipe rail. */
const PIN_QUERY = '(min-width: 1024px) and (min-height: 700px) and (hover: hover) and (pointer: fine)';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Vertical scroll needed per pixel of sideways travel (below 1, the shelves move a little faster than the page). */
const RUNWAY_RATIO = 0.74;

export interface SignatureCollectionsSectionProps {
  settings?: MerchandisingSettings;
}

/**
 * The pantry gallery. On desktop the section pins under the header and the shelves travel
 * sideways as the page scrolls (one scroll-driven moment, transform only). On touch screens it
 * is a native scroll-snap rail. Under reduced motion it is the same rail with no image drift.
 */
export default function SignatureCollectionsSection({
  settings: propSettings,
}: SignatureCollectionsSectionProps = {}) {
  const { language, isRtl } = useLanguage();
  const contextSettings = useMerchandisingSettings();
  const activeSettings = propSettings || contextSettings || DEFAULT_MERCHANDISING;
  const copy = SECTION_COPY[language] || SECTION_COPY.en;
  const reducedMotion = usePrefersReducedMotion();
  const products = useCatalogProducts();

  const tiles = useMemo(() => {
    const visibility = activeSettings.categoryVisibility || {};
    const rawCollections = Array.isArray(activeSettings.collections)
      ? activeSettings.collections
      : DEFAULT_MERCHANDISING.collections;
    const byKey = new Map<string, (typeof rawCollections)[number]>();

    for (const col of rawCollections) {
      const cKey = canonicalCollectionKey(col.collectionId);
      const existing = byKey.get(cKey);
      if (!existing) {
        byKey.set(cKey, col);
      } else {
        const hidden = existing.visible === false || col.visible === false;
        byKey.set(cKey, {
          ...existing,
          ...col,
          visible: hidden ? false : col.visible !== false,
        });
      }
    }

    const isVisible = (cKey: string) => {
      const col = byKey.get(cKey);
      if (col?.visible === false) return false;
      for (const alias of getEquivalentCollectionIds(cKey)) {
        if (visibility[alias] === false) return false;
      }
      return true;
    };

    const resolved: Array<{
      id: string;
      cKey: string;
      title: string;
      subtitle: string;
      image: string;
      alt: string;
      link: string;
      badge?: string;
    }> = [];
    const seen = new Set<string>();

    for (const base of CURATED_TILES) {
      if (!isVisible(base.canonicalKey)) continue;
      seen.add(base.canonicalKey);
      const override = byKey.get(base.canonicalKey);
      const title =
        override && (language === 'ur' ? override.title_ur || override.title_en : override.title_en)
          ? language === 'ur'
            ? override.title_ur || override.title_en
            : override.title_en
          : base.title[language] || base.title.en;
      resolved.push({
        id: override?.collectionId || base.id,
        cKey: base.canonicalKey,
        title,
        subtitle: base.subtitle[language] || base.subtitle.en,
        image: override?.image || base.image,
        alt: base.alt[language] || base.alt.en,
        link: override?.slug || base.link,
        badge: override?.badge,
      });
    }

    // Include explicitly published custom admin collections (e.g., seasonal deals) if custom-titled/imaged
    for (const col of rawCollections) {
      const cKey = canonicalCollectionKey(col.collectionId);
      if (seen.has(cKey) || !isVisible(cKey)) continue;
      const isDefaultCollection = DEFAULT_MERCHANDISING.collections.some(
        (d) => d.collectionId === col.collectionId && d.title_en === col.title_en && !col.image,
      );
      if (isDefaultCollection) continue;
      seen.add(cKey);
      resolved.push({
        id: col.collectionId,
        cKey,
        title: language === 'ur' ? col.title_ur || col.title_en : col.title_en || col.collectionId,
        subtitle: '',
        image: col.image || '/images/drafts-premium-20261122/04-dry-fruit-hamper-top.webp',
        alt: col.title_en || col.collectionId,
        link: col.slug || `/shop/${col.collectionId}`,
        badge: col.badge,
      });
    }

    const order = activeSettings.categoryOrder || [];
    const defaultSig = DEFAULT_MERCHANDISING.categoryOrder.map(canonicalCollectionKey).join(',');
    const activeSig = order.map(canonicalCollectionKey).join(',');
    const hasCustomOrder = order.length > 0 && activeSig !== defaultSig;
    const forcedSeason = Boolean(
      activeSettings.seasonalMode &&
        activeSettings.seasonalMode !== 'auto' &&
        activeSettings.seasonalMode !== 'default',
    );
    const seasonal = getSeasonalTheme(activeSettings.seasonalMode);
    const effectiveOrder =
      forcedSeason && seasonal
        ? seasonal.categoryOrder
        : hasCustomOrder
          ? order
          : seasonal
            ? seasonal.categoryOrder
            : order;

    if (effectiveOrder.length > 0) {
      const norm = effectiveOrder.map(canonicalCollectionKey);
      resolved.sort((a, b) => {
        const ia = norm.indexOf(a.cKey);
        const ib = norm.indexOf(b.cKey);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      });
    }

    return resolved;
  }, [activeSettings, language]);

  // Live shelf sizes, counted the same way the shop page filters a category.
  const counts = useMemo(() => {
    const result = new Map<string, number>();
    for (const tile of tiles) {
      const slug = /^\/shop\/([a-z0-9-]+)$/i.exec(tile.link)?.[1];
      if (!slug) continue;
      result.set(tile.id, products.filter((product) => productMatchesCategory(product, slug)).length);
    }
    return result;
  }, [products, tiles]);

  // A curated shelf needs at least two products to earn a panel; merchant-published collections always show.
  const shelves = useMemo(
    () =>
      tiles.filter((tile) => {
        if (!CURATED_TILES.some((base) => base.canonicalKey === tile.cKey)) return true;
        const count = counts.get(tile.id);
        return count === undefined || count >= 2;
      }),
    [counts, tiles],
  );

  const sectionRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLOListElement | null>(null);
  const progressRef = useRef<HTMLSpanElement | null>(null);
  const mediaRefs = useRef<Array<HTMLDivElement | null>>([]);
  const geometryRef = useRef<{ travel: number; pinTop: number; step: number; viewportWidth: number; items: Array<{ left: number; width: number }> }>({
    travel: 0,
    pinTop: 0,
    step: 0,
    viewportWidth: 0,
    items: [],
  });
  const [pinned, setPinned] = useState(false);
  const [travel, setTravel] = useState(0);
  const [edge, setEdge] = useState<{ start: boolean; end: boolean }>({ start: true, end: false });

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      setPinned(false);
      return;
    }
    const query = window.matchMedia(PIN_QUERY);
    const sync = () => setPinned(query.matches);
    sync();
    query.addEventListener?.('change', sync);
    return () => query.removeEventListener?.('change', sync);
  }, [reducedMotion]);

  const headerBottom = () => {
    const header = typeof document !== 'undefined' ? document.getElementById('main-navigation-header') : null;
    return header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 0;
  };

  // Geometry: how far the shelves travel, where each card sits, and the header line to pin under.
  const measure = useCallback(() => {
    const track = trackRef.current;
    const viewport = viewportRef.current;
    if (!track || !viewport) return;
    const items = Array.from(track.children).map((child) => {
      const element = child as HTMLElement;
      return { left: element.offsetLeft, width: element.offsetWidth };
    });
    const step = items.length > 1 ? Math.abs(items[1].left - items[0].left) : items[0]?.width || 320;
    const geometry = geometryRef.current;
    geometry.items = items;
    geometry.step = step;
    geometry.viewportWidth = viewport.clientWidth;
    if (pinned) {
      geometry.travel = Math.max(0, Math.round(track.scrollWidth - viewport.clientWidth));
      setTravel(geometry.travel);
    } else {
      geometry.travel = 0;
      setTravel(0);
    }
  }, [pinned]);

  useEffect(() => {
    measure();
    if (typeof window === 'undefined') return;
    const track = trackRef.current;
    const viewport = viewportRef.current;
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && track && viewport) {
      observer = new ResizeObserver(() => measure());
      observer.observe(track);
      observer.observe(viewport);
    }
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure, shelves.length, language]);

  // Image drift: each photograph slides a little against the direction of travel.
  const drift = useCallback(
    (centers: number[], viewportWidth: number) => {
      if (reducedMotion) return;
      centers.forEach((center, index) => {
        const media = mediaRefs.current[index];
        if (!media) return;
        const relative = clamp((center - viewportWidth / 2) / viewportWidth, -1.2, 1.2);
        media.style.transform = `translate3d(${(-relative * 7).toFixed(2)}%, 0, 0)`;
      });
    },
    [reducedMotion],
  );

  const setEdges = useCallback((start: boolean, end: boolean) => {
    setEdge((current) => (current.start === start && current.end === end ? current : { start, end }));
  }, []);

  // Pinned mode: vertical scroll drives the horizontal track.
  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!pinned || !section || !track || travel <= 0 || typeof window === 'undefined') {
      if (track) track.style.transform = '';
      if (progressRef.current) progressRef.current.style.transform = 'scaleX(0)';
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const geometry = geometryRef.current;
      const pinTop = headerBottom();
      if (Math.abs(pinTop - geometry.pinTop) > 1) {
        geometry.pinTop = pinTop;
        section.style.setProperty('--pin-top', `${pinTop}px`);
      }
      const progress = clamp((pinTop - rect.top) / (travel * RUNWAY_RATIO), 0, 1);
      const offset = progress * travel;
      track.style.transform = `translate3d(${isRtl ? offset : -offset}px, 0, 0)`;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      drift(
        geometry.items.map((item) => item.left + item.width / 2 + (isRtl ? offset : -offset)),
        geometry.viewportWidth,
      );
      setEdges(progress <= 0.002, progress >= 0.998);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    section.style.setProperty('--pin-top', `${headerBottom()}px`);
    geometryRef.current.pinTop = headerBottom();
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [drift, isRtl, pinned, setEdges, travel]);

  // Rail mode: the native horizontal scroll drives the drift and the progress line.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (pinned || !viewport || typeof window === 'undefined') return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = viewport.getBoundingClientRect();
      const items = Array.from(trackRef.current?.children || []).map((child) => (child as HTMLElement).getBoundingClientRect());
      drift(
        items.map((item) => item.left - box.left + item.width / 2),
        box.width,
      );
      const max = viewport.scrollWidth - viewport.clientWidth;
      const position = Math.abs(viewport.scrollLeft);
      const progress = max > 0 ? clamp(position / max, 0, 1) : 1;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      setEdges(position <= 2, position >= max - 2);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    viewport.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      viewport.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [drift, pinned, setEdges, shelves.length]);

  /** Moves one shelf forward or back: page scroll when pinned, rail scroll otherwise. */
  const go = (direction: 1 | -1) => {
    const geometry = geometryRef.current;
    const step = geometry.step || 320;
    if (pinned && travel > 0 && sectionRef.current) {
      const rect = sectionRef.current.getBoundingClientRect();
      const runway = travel * RUNWAY_RATIO;
      const current = clamp((geometry.pinTop - rect.top) / runway, 0, 1) * travel;
      const target = clamp(Math.round(current / step + direction) * step, 0, travel);
      window.scrollTo({ top: window.scrollY + rect.top - geometry.pinTop + (target / travel) * runway, behavior: 'smooth' });
      return;
    }
    viewportRef.current?.scrollBy({ left: step * direction * (isRtl ? -1 : 1), behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  // Keyboard users: bring a focused shelf into view when the track is pinned off-screen.
  const onFocusCapture = (event: React.FocusEvent<HTMLOListElement>) => {
    if (!pinned || travel <= 0 || !sectionRef.current) return;
    const item = (event.target as HTMLElement).closest('li');
    const track = trackRef.current;
    if (!item || !track) return;
    const index = Array.from(track.children).indexOf(item);
    const geometry = geometryRef.current;
    const box = geometry.items[index];
    if (!box) return;
    const edgeOffset = isRtl ? track.scrollWidth - (box.left + box.width) : box.left;
    const target = clamp(edgeOffset - 48, 0, travel);
    const rect = sectionRef.current.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + rect.top - geometry.pinTop + target * RUNWAY_RATIO, behavior: 'auto' });
  };

  const total = products.length;
  const headingClass =
    language === 'ur'
      ? 'font-urdu text-[1.7rem] sm:text-[2.2rem] lg:text-[2.6rem] leading-[1.9]'
      : language === 'ar'
        ? 'font-arabic text-[1.9rem] sm:text-[2.4rem] lg:text-[2.9rem] leading-[1.45]'
        : 'chapter-title text-[2.15rem] sm:text-[2.8rem] lg:text-[3.35rem]';
  const titleClass =
    language === 'ur'
      ? 'font-urdu text-[1.3rem] leading-[1.9]'
      : language === 'ar'
        ? 'font-arabic text-[1.45rem] leading-[1.5]'
        : 'chapter-title text-[1.6rem] sm:text-[1.75rem]';

  return (
    <section
      ref={sectionRef}
      id="allbarka-pantry"
      dir={isRtl ? 'rtl' : 'ltr'}
      aria-labelledby="signature-collections-heading"
      data-testid="signature-collections-section"
      data-gallery-mode={pinned && travel > 0 ? 'pinned' : 'rail'}
      className="pantry-gallery relative w-full bg-[var(--color-base,#FDFBF7)] text-[var(--color-text-primary,#29231D)]"
      style={pinned && travel > 0 ? { height: `calc(100vh - var(--pin-top, 0px) + ${Math.round(travel * RUNWAY_RATIO)}px)` } : undefined}
    >
      <div className="pantry-stage flex w-full flex-col py-14 sm:py-20">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-10">
          <div className="max-w-[40rem]">
            <h2
              id="signature-collections-heading"
              lang={language}
              dir="auto"
              className={`text-[var(--color-text-primary,#29231D)] [text-wrap:balance] ${headingClass}`}
            >
              {copy.heading}
            </h2>
            <p dir="auto" className="mt-3 max-w-[34rem] text-[15px] leading-relaxed text-[var(--color-text-secondary,#635B52)]">
              {copy.description}
            </p>
          </div>
          <div className="flex items-center gap-4 sm:gap-5">
            <Link
              to="/shop"
              className="me-auto inline-flex min-h-[44px] items-center text-sm font-semibold text-[var(--color-accent-text,#806326)] underline decoration-[#C7982F]/50 underline-offset-[6px] transition-colors hover:decoration-[#C7982F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C7982F] lg:me-0"
            >
              <span dir="auto">{copy.exploreAll}</span>
            </Link>
            <span aria-hidden="true" className="relative hidden h-px w-24 overflow-hidden bg-[var(--color-border,#E5DED3)] sm:block lg:w-32">
              <span ref={progressRef} className="absolute inset-0 origin-left rtl:origin-right bg-[#C7982F]" style={{ transform: 'scaleX(0)' }} />
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => go(-1)}
                disabled={edge.start}
                aria-label={copy.previous}
                className="pantry-nav flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-border,#E5DED3)] text-[var(--color-text-primary,#29231D)] transition-colors hover:border-[#C7982F] hover:text-[var(--color-accent-text,#806326)] disabled:opacity-35 disabled:hover:border-[var(--color-border,#E5DED3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7982F]"
              >
                <ChevronLeft size={18} aria-hidden="true" className="rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                disabled={edge.end}
                aria-label={copy.next}
                className="pantry-nav flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-border,#E5DED3)] text-[var(--color-text-primary,#29231D)] transition-colors hover:border-[#C7982F] hover:text-[var(--color-accent-text,#806326)] disabled:opacity-35 disabled:hover:border-[var(--color-border,#E5DED3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7982F]"
              >
                <ChevronRight size={18} aria-hidden="true" className="rtl:rotate-180" />
              </button>
            </div>
          </div>
        </div>

        <div ref={viewportRef} className="pantry-viewport relative mt-8 w-full sm:mt-10">
          <ol
            ref={trackRef}
            aria-label={copy.shelves}
            onFocusCapture={onFocusCapture}
            className="pantry-track relative flex w-max gap-4 sm:gap-5 lg:gap-6"
          >
            {shelves.map((tile, index) => {
              const count = counts.get(tile.id);
              return (
                <li key={tile.id} className="pantry-item shrink-0">
                  <Link
                    to={tile.link}
                    draggable={false}
                    className="pantry-card group relative block overflow-hidden rounded-[4px] bg-[#0A2A23] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#C7982F]"
                  >
                    <div
                      ref={(element) => {
                        mediaRefs.current[index] = element;
                      }}
                      className="pantry-card-media absolute inset-y-0 -start-[9%] w-[118%]"
                    >
                      <img
                        src={tile.image}
                        srcSet={srcSetFor(tile.image)}
                        sizes={srcSetFor(tile.image) ? '(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 420px' : undefined}
                        alt={tile.alt}
                        width={800}
                        height={800}
                        // The first shelves sit just below the hero: fetch them early but behind the hero photograph.
                        loading={index < 3 ? 'eager' : 'lazy'}
                        fetchPriority={index < 3 ? 'low' : 'auto'}
                        decoding="async"
                        draggable={false}
                        onLoad={(event) => event.currentTarget.classList.add('is-loaded')}
                        onError={(event) => {
                          if (!event.currentTarget.src.endsWith('/images/product-placeholder.svg')) {
                            event.currentTarget.removeAttribute('srcset');
                            event.currentTarget.src = '/images/product-placeholder.svg';
                          }
                        }}
                        className="gallery-card-image h-full w-full object-cover"
                      />
                    </div>
                    <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_top,rgba(2,22,18,0.9)_0%,rgba(2,22,18,0.55)_34%,rgba(2,22,18,0.08)_62%,rgba(2,22,18,0)_100%)]" />
                    {tile.badge && (
                      <span className="absolute start-4 top-4 rounded-[3px] bg-[#042821]/85 px-2.5 py-1 text-[11px] font-semibold text-[#E4C783] backdrop-blur-[2px]">
                        {tile.badge}
                      </span>
                    )}
                    {index < 3 && <PhotoTapHint />}
                    <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                      <h3 lang={language} dir="auto" className={`text-[#FDFBF7] ${titleClass}`}>
                        {tile.title}
                      </h3>
                      {tile.subtitle && (
                        <p dir="auto" className="mt-1.5 text-[13px] leading-snug text-[#F2ECE2]/80">
                          {tile.subtitle}
                        </p>
                      )}
                      <div className="relative mt-4 flex min-h-[36px] items-center justify-between pt-3">
                        <span aria-hidden="true" className="gallery-card-rule absolute inset-x-0 top-0 h-px bg-[#E4C783]/70" />
                        <span dir="auto" className="text-[12.5px] font-medium text-[#E4C783]">
                          {typeof count === 'number' && count > 0 ? copy.count(count) : ''}
                        </span>
                        <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full border border-[#FDFBF7]/35 text-[#FDFBF7] transition-colors duration-300 group-hover:border-[#E4C783] group-hover:bg-[#E4C783] group-hover:text-[#1A150B]">
                          <ArrowUpRight size={16} className="rtl:-scale-x-100" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
            <li className="pantry-item shrink-0">
              <Link
                to="/shop"
                draggable={false}
                className="pantry-card pantry-card-whole group relative flex flex-col items-center justify-center overflow-hidden rounded-[4px] bg-[#042821] p-8 text-center text-[#FDFBF7] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#C7982F]"
              >
                <span aria-hidden="true" className="absolute inset-3 rounded-[2px] border border-[#E4C783]/25" />
                <span aria-hidden="true" className="block h-20 w-20 transition-transform duration-500 group-hover:scale-[1.06] motion-reduce:transition-none">
                  <AllBarkaCrestVector />
                </span>
                <span lang={language} dir="auto" className={`mt-6 block ${titleClass}`}>
                  {copy.wholeTitle}
                </span>
                <span dir="auto" className="mt-2 block text-[13px] text-[#F2ECE2]/75">
                  {copy.wholeSubtitle}
                </span>
                {total > 0 && (
                  <span dir="auto" className="mt-5 block text-[12.5px] font-medium text-[#E4C783]">
                    {copy.count(total)}
                  </span>
                )}
              </Link>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
