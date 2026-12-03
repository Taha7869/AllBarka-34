/**
 * Owner-supplied AllBarka branded photographs (3 Dec 2026) used outside the section covers.
 * Each image has a 1600w file and an 800w sibling; alt text is written for the actual picture.
 */
type Localized = { en: string; ur: string; ar: string };

export interface BrandedImage {
  src: string;
  src800: string;
  srcSet: string;
  width: number;
  height: number;
  alt: Localized;
}

const BASE = '/images/branded-20261203';

function image(path: string, alt: Localized): BrandedImage {
  const src = `${BASE}/${path}.webp`;
  const src800 = `${BASE}/${path}-800.webp`;
  return { src, src800, srcSet: `${src800} 800w, ${src} 1600w`, width: 1600, height: 900, alt };
}

export const BRANDED_IMAGERY = {
  handGrading: image('story/story-hand-grading', {
    en: 'Hands sorting pistachios and almonds by size beside a brass scale and an AllBarka pouch',
    ur: 'پیتل کے ترازو اور البرکہ پاؤچ کے ساتھ ہاتھوں سے پستے اور بادام کی سائز کے حساب سے چھانٹی',
    ar: 'أيدٍ تفرز الفستق واللوز حسب الحجم بجانب ميزان نحاسي وكيس من البركة',
  }),
  sealing: image('story/story-sealing-freshness', {
    en: 'Ribbon-tied AllBarka gift boxes, emerald pouches, a date stamp and a card on a packing table',
    ur: 'پیکنگ میز پر ربن سے بندھے البرکہ گفٹ باکس، سبز پاؤچ، تاریخ کی مہر اور کارڈ',
    ar: 'علب هدايا البركة المربوطة بالشرائط وأكياس زمردية وختم تاريخ وبطاقة على طاولة التغليف',
  }),
  wholesale: image('covers/cover-wholesale-bulk', {
    en: 'Row of emerald AllBarka bulk pouches, a brass scale with nuts and stacked ribboned gift boxes',
    ur: 'البرکہ کے سبز بلک پاؤچوں کی قطار، میوے والا پیتل کا ترازو اور ربن والے گفٹ باکسوں کا ڈھیر',
    ar: 'صف من أكياس البركة الزمردية بالجملة وميزان نحاسي بالمكسرات وعلب هدايا مكدسة بشرائط',
  }),
  journal: image('covers/cover-journal-guides', {
    en: 'Open notebook beside a cup of tea, dates and an AllBarka pouch of roasted pistachios',
    ur: 'کھلی نوٹ بک کے ساتھ چائے کا کپ، کھجوریں اور البرکہ کا بھنے پستوں کا پاؤچ',
    ar: 'دفتر مفتوح بجانب كوب شاي وتمور وكيس فستق محمص من البركة',
  }),
} as const;

export const brandedAlt = (image: BrandedImage, language: string) =>
  language === 'ur' ? image.alt.ur : language === 'ar' ? image.alt.ar : image.alt.en;
