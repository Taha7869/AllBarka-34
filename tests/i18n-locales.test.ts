import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { buildLocale } from '../src/i18n/localeSources';
import { ensureLocale, getLocale } from '../src/i18n/locales';

for (const lang of ['en', 'ur', 'ar'] as const) {
  test(`generated ${lang}.json matches the translation modules (run npm run i18n:build if this fails)`, () => {
    const committed = JSON.parse(fs.readFileSync(`src/i18n/generated/${lang}.json`, 'utf8'));
    assert.deepEqual(committed, buildLocale(lang));
  });
}

test('every language has the same keys, and Urdu/Arabic are really translated', () => {
  const en = buildLocale('en');
  const ur = buildLocale('ur');
  const ar = buildLocale('ar');
  // UR/AR fall back to English only for core keys; most strings must differ from English.
  const translatedUr = Object.keys(ur).filter(key => ur[key] !== en[key]).length;
  const translatedAr = Object.keys(ar).filter(key => ar[key] !== en[key]).length;
  assert.ok(translatedUr / Object.keys(ur).length > 0.8, `only ${translatedUr} Urdu strings differ from English`);
  assert.ok(translatedAr / Object.keys(ar).length > 0.8, `only ${translatedAr} Arabic strings differ from English`);
  assert.equal(ur.home !== undefined && ar.home !== undefined, true);
});

test('Node resolves #i18n-extra eagerly so server-side renders in Urdu work on the first pass', async () => {
  assert.ok(getLocale('ur'), 'Urdu should be available synchronously in Node');
  assert.ok(getLocale('ar'), 'Arabic should be available synchronously in Node');
  assert.equal(await ensureLocale('ur'), getLocale('ur'));
});

test('browser build keeps Urdu and Arabic out of the main bundle', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  assert.equal(pkg.imports['#i18n-extra'].browser, './src/i18n/extraLocales.lazy.ts');
  const lazy = fs.readFileSync('src/i18n/extraLocales.lazy.ts', 'utf8');
  assert.doesNotMatch(lazy, /^import .*generated\/(ur|ar)\.json/m, 'lazy loader must not import UR/AR statically');
  const language = fs.readFileSync('src/contexts/LanguageContext.tsx', 'utf8');
  assert.doesNotMatch(language, /from '\.\/\w+Translations'/, 'LanguageContext must not import translation modules');
  const indexChunks = fs.existsSync('dist/assets') ? fs.readdirSync('dist/assets').filter(name => /^index-.*\.js$/.test(name)) : [];
  const en = buildLocale('en');
  const ur = buildLocale('ur');
  const distinctive = Object.keys(ur).filter(key => ur[key] !== en[key] && ur[key].length > 25).map(key => ur[key]);
  for (const chunk of indexChunks) {
    const source = fs.readFileSync(`dist/assets/${chunk}`, 'utf8');
    // A few Urdu phrases may also be hard-coded in components; the whole dictionary must not be there.
    const found = distinctive.filter(value => source.includes(value)).length;
    assert.ok(found < 10, `${chunk} contains ${found} of ${distinctive.length} Urdu dictionary strings`);
  }
});
