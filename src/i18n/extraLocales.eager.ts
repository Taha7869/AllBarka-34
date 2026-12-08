// Node (tests, server bundle): Urdu and Arabic are available synchronously, so renderToStaticMarkup
// with initialLanguage="ur" renders Urdu on the first pass. Selected through package.json "imports".
import ur from './generated/ur.json';
import ar from './generated/ar.json';

export const eagerLocales: Partial<Record<'ur' | 'ar', Record<string, string>>> = { ur, ar };

export function loadExtraLocale(lang: 'ur' | 'ar'): Promise<Record<string, string>> {
  return Promise.resolve(lang === 'ur' ? ur : ar);
}
