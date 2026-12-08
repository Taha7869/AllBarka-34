// Writes src/i18n/generated/{en,ur,ar}.json from the *Translations modules (the source of truth).
// EN ships in the main bundle; UR and AR load only when a visitor picks that language.
// Run after editing any translation module:  npm run i18n:build   (tests/i18n-locales.test.ts fails if stale)
import fs from 'node:fs';
import path from 'node:path';
import { buildLocale } from '../../src/i18n/localeSources';

const dir = path.resolve('src/i18n/generated');
fs.mkdirSync(dir, { recursive: true });
for (const lang of ['en', 'ur', 'ar'] as const) {
  const dict = buildLocale(lang);
  fs.writeFileSync(path.join(dir, `${lang}.json`), JSON.stringify(dict, null, 1) + '\n');
  console.log(`${lang}: ${Object.keys(dict).length} keys`);
}
