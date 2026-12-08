// The translation modules merged into one dictionary per language, in lookup order: the first module
// with a non-empty string for a key wins (the same order LanguageContext's t() used before the split).
// Used only by scripts/i18n/build-locales.ts and tests; the storefront imports src/i18n/generated/*.json.
import { voiceTranslations } from '../contexts/voiceTranslations';
import { giftGameTranslations } from '../contexts/giftGameTranslations';
import { rewardTranslations } from '../contexts/rewardTranslations';
import { celebrationsTranslations } from '../contexts/celebrationsTranslations';
import { contentTranslations } from '../contexts/contentTranslations';
import { staffTranslations } from '../contexts/staffTranslations';
import { adminExpansionTranslations } from '../contexts/adminExpansionTranslations';
import { destinationTranslations } from '../contexts/destinationTranslations';
import { shoppingQualityTranslations } from '../contexts/shoppingQualityTranslations';
import { trackingTranslations } from '../contexts/trackingTranslations';
import { weightTranslations } from '../contexts/weightTranslations';
import { checkoutReliabilityTranslations } from '../contexts/checkoutReliabilityTranslations';
import { conciergeTranslations } from '../contexts/conciergeTranslations';
import { shippingTranslations } from '../contexts/shippingTranslations';
import { updateTranslations } from '../contexts/updateTranslations';
import { authTranslations } from '../contexts/authTranslations';
import { trendTranslations } from '../contexts/trendTranslations';
import { catalogTranslations } from '../contexts/catalogTranslations';
import { boutiqueTranslations } from '../contexts/boutiqueTranslations';
import { coreTranslations } from '../contexts/coreTranslations';

type Lang = 'en' | 'ur' | 'ar';
type Source = Partial<Record<Lang, Record<string, string>>>;

const SOURCES: Source[] = [
  voiceTranslations, giftGameTranslations, rewardTranslations, celebrationsTranslations, contentTranslations,
  staffTranslations, adminExpansionTranslations, destinationTranslations, shoppingQualityTranslations,
  trackingTranslations, weightTranslations, checkoutReliabilityTranslations,
  conciergeTranslations as unknown as Source, shippingTranslations, updateTranslations, authTranslations,
  trendTranslations, catalogTranslations, boutiqueTranslations, coreTranslations,
] as Source[];

/** Merged dictionary for one language. For UR/AR a key missing in every module falls back to the core
 *  English string, exactly as the old t() did (`TRANSLATIONS.en[key]`), so no visible text changes. */
export function buildLocale(lang: Lang): Record<string, string> {
  const out: Record<string, string> = {};
  for (const source of SOURCES) {
    const dict = source[lang] || {};
    for (const [key, value] of Object.entries(dict)) {
      if (typeof value === 'string' && value && !(key in out)) out[key] = value;
    }
  }
  if (lang !== 'en') {
    for (const [key, value] of Object.entries(coreTranslations.en)) {
      if (value && !(key in out)) out[key] = value;
    }
  }
  return Object.fromEntries(Object.keys(out).sort().map(key => [key, out[key]]));
}
