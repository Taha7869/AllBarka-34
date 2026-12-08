// Locale dictionaries. English is bundled; Urdu/Arabic come from #i18n-extra (lazy chunks in the
// browser, eager in Node). Source of truth: src/contexts/*Translations.ts -> npm run i18n:build.
import en from './generated/en.json';
import { eagerLocales, loadExtraLocale } from '#i18n-extra';

export type LocaleCode = 'en' | 'ur' | 'ar';
export type LocaleDictionary = Record<string, string>;

const cache: Partial<Record<LocaleCode, LocaleDictionary>> = { en: en as LocaleDictionary, ...eagerLocales };
const pending: Partial<Record<LocaleCode, Promise<LocaleDictionary>>> = {};

export function getLocale(lang: LocaleCode): LocaleDictionary | undefined {
  return cache[lang];
}

export function ensureLocale(lang: LocaleCode): Promise<LocaleDictionary> {
  const ready = cache[lang];
  if (ready) return Promise.resolve(ready);
  if (!pending[lang]) {
    pending[lang] = loadExtraLocale(lang as 'ur' | 'ar').then(dict => {
      cache[lang] = dict;
      return dict;
    }).finally(() => { delete pending[lang]; });
  }
  return pending[lang]!;
}
