import type { Product } from '../types';
import type { LanguageCode } from '../contexts/LanguageContext';
import type { ChapterId } from './awardCopy';
import { sortAndDedupePortions } from '../lib/productSelection';
import { initialCardPortion } from '../lib/merchandisingPresentation';
import { isPackagingProduct } from '../lib/packagingMoq';
import { getProductImage } from '../data/products';
import { getLocalized } from '../utils/localize';

/** Cut-outs made from the owner-approved pack shots by scripts/award/make-plates.py (no people, no hands). */
export const plateImage = (id: string) => `/images/award/plates/${id}.webp`;

/** Short, claim-free display names (catalogue names keep their full wording on the product page). */
export const PLATE_LABELS: Record<string, Record<LanguageCode, string>> = {
  'medjool-dates': { en: 'Medjool Dates', ur: 'میڈجول کھجور', ar: 'تمر المجهول' },
  'ajwa-dates': { en: 'Ajwa Dates', ur: 'عجوہ کھجور', ar: 'تمر العجوة' },
  pista: { en: 'Pistachios', ur: 'پستہ', ar: 'فستق' },
  kaju: { en: 'Cashews', ur: 'کاجو', ar: 'كاجو' },
  badam: { en: 'Almonds', ur: 'بادام', ar: 'لوز' },
  akhroot: { en: 'Walnuts', ur: 'اخروٹ', ar: 'جوز' },
  'pine-nuts': { en: 'Chilgoza', ur: 'چلغوزہ', ar: 'صنوبر' },
  'golden-raisins': { en: 'Golden Raisins', ur: 'سنہری کشمش', ar: 'زبيب ذهبي' },
  kishmish: { en: 'Green Raisins', ur: 'سبز کشمش', ar: 'زبيب أخضر' },
  khubani: { en: 'Apricots', ur: 'خوبانی', ar: 'مشمش مجفف' },
  'afghan-figs': { en: 'Dried Figs', ur: 'انجیر', ar: 'تين مجفف' },
  'org-honey': { en: 'Honey', ur: 'شہد', ar: 'عسل' },
  'org-saffron': { en: 'Saffron', ur: 'زعفران', ar: 'زعفران' },
  'bundle-ramadan-ready': { en: 'Ramadan Box', ur: 'رمضان باکس', ar: 'صندوق رمضان' },
  'bid-box-luxury-tin': { en: 'Floral Tin Bid Box', ur: 'فلورل ٹن بِد باکس', ar: 'علبة بِد معدنية' },
  'bid-box-card-nikkah': { en: 'Nikkah Card Bid Box', ur: 'نکاح کارڈ بِد باکس', ar: 'علبة بِد للنكاح' },
  'bid-box-acrylic-royal': { en: 'Acrylic Royal Bid Box', ur: 'ایکریلک رائل بِد باکس', ar: 'علبة بِد أكريليك' },
  'bundle-silver-hamper': { en: 'Silver Hamper', ur: 'سلور ہیمپر', ar: 'سلة فضية' },
  'bundle-gold-hamper': { en: 'Gold Hamper', ur: 'گولڈ ہیمپر', ar: 'سلة ذهبية' },
  'bundle-platinum-hamper': { en: 'Platinum Hamper', ur: 'پلاٹینم ہیمپر', ar: 'سلة بلاتينية' },
  'bundle-royal-feast': { en: 'Royal Feast Box', ur: 'رائل فیسٹ باکس', ar: 'صندوق الوليمة الملكية' },
};

/** The six bowls that gather round the barkat seal in the hero. */
export const HERO_PLATES = ['medjool-dates', 'pista', 'badam', 'org-saffron', 'kaju', 'ajwa-dates'] as const;

export const CHAPTERS: Array<{ id: ChapterId; tone: 'emerald' | 'cream'; plates: string[] }> = [
  { id: 'mehmaan', tone: 'emerald', plates: ['pista', 'kaju', 'badam', 'akhroot', 'pine-nuts', 'golden-raisins'] },
  { id: 'iftar', tone: 'cream', plates: ['ajwa-dates', 'medjool-dates', 'afghan-figs', 'org-honey', 'khubani', 'bundle-ramadan-ready'] },
  { id: 'shaadi', tone: 'emerald', plates: ['bid-box-luxury-tin', 'bid-box-card-nikkah', 'bid-box-acrylic-royal', 'bundle-gold-hamper'] },
  { id: 'tohfa', tone: 'cream', plates: ['bundle-silver-hamper', 'bundle-platinum-hamper', 'bundle-royal-feast', 'org-saffron'] },
];

export function plateLabel(id: string, language: LanguageCode, product?: Product): string {
  return PLATE_LABELS[id]?.[language] || (product ? getLocalized(product, 'name', language) : '') || PLATE_LABELS[id]?.en || id;
}

/** Products that have a cut-out in public/images/award/plates (scripts/award/make-plates.py). */
export const CUTOUT_IDS: ReadonlySet<string> = new Set([
  'afghan-figs', 'ajwa-dates', 'akhroot', 'alubukhara', 'badam', 'bid-box-acrylic-royal', 'bid-box-card-nikkah', 'bid-box-luxury-tin',
  'bundle-gold-hamper', 'bundle-platinum-hamper', 'bundle-ramadan-ready', 'bundle-royal-feast', 'bundle-silver-hamper', 'chanay', 'chia_seeds',
  'golden-raisins', 'green-cardamom', 'kaju', 'khubani', 'kishmish', 'medjool-dates', 'org-ghee', 'org-honey', 'org-saffron', 'pine-nuts', 'pista', 'pumpkin_seeds',
]);

export function productVisual(product: Pick<Product, 'id' | 'image' | 'imageName'> | undefined, id = product?.id || ''): { src: string; cutout: boolean } {
  if (CUTOUT_IDS.has(id)) return { src: plateImage(id), cutout: true };
  return { src: product ? getProductImage(product) : '/images/product-placeholder.svg', cutout: false };
}

export interface PlateOffer {
  /** Sellable portions with a positive current price, in the catalogue's sort order. */
  portions: Array<{ label: string; price: number }>;
  defaultPortion: string;
  minPrice: number;
  /** Simple products can go straight into the bag; packaging, bid boxes and quote-only items open their page. */
  mode: 'add' | 'options' | 'quote' | 'unavailable';
}

export function plateOffer(product: Product | undefined): PlateOffer {
  if (!product || product.active === false) return { portions: [], defaultPortion: '', minPrice: 0, mode: 'unavailable' };
  const disabled = new Set((product.variants || []).filter(v => v.available === false).map(v => v.label));
  const labels = sortAndDedupePortions(
    Object.keys(product.prices || {}).filter(label => !disabled.has(label) && Number.isFinite(product.prices[label]) && product.prices[label] > 0),
  );
  const portions = labels.map(label => ({ label, price: product.prices[label] }));
  const minPrice = portions.length ? Math.min(...portions.map(p => p.price)) : 0;
  const quote = Boolean(product.quoteOnly || (product as Product & { orderMode?: string }).orderMode === 'inquiry_quote');
  let mode: PlateOffer['mode'] = 'add';
  if (quote || (!portions.length && (product.isBidBox || isPackagingProduct(product)))) mode = 'quote';
  else if (!portions.length || product.inStock === false) mode = 'unavailable';
  else if (product.isBidBox || isPackagingProduct(product)) mode = 'options';
  return { portions, defaultPortion: portions.length ? initialCardPortion(product, labels) : '', minPrice, mode };
}

export const formatRs = (value: number) => `Rs. ${Math.round(value).toLocaleString('en-PK')}`;
