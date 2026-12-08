// Browser build: Urdu and Arabic dictionaries are separate chunks, fetched only when chosen.
// Selected through package.json "imports" (#i18n-extra, "browser" condition).
export const eagerLocales: Partial<Record<'ur' | 'ar', Record<string, string>>> = {};

export function loadExtraLocale(lang: 'ur' | 'ar'): Promise<Record<string, string>> {
  return (lang === 'ur' ? import('./generated/ur.json') : import('./generated/ar.json')).then(m => m.default as Record<string, string>);
}
