import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../src/contexts/LanguageContext';
import { ThemeProvider } from '../src/contexts/ThemeContext';
import { CatalogProvider } from '../src/contexts/CatalogContext';
import { MerchandisingProvider } from '../src/contexts/MerchandisingContext';
import { ProductMediaProvider } from '../src/contexts/ProductMediaContext';
import { CartProvider } from '../src/contexts/CartContext';
import { StorefrontContentProvider } from '../src/contexts/StorefrontContentContext';
import { PRODUCTS } from '../src/data/products';
import { routeMetadata } from '../src/lib/routeDocument';
import AwardLayout from '../src/award/AwardLayout';
import AwardHome from '../src/award/pages/AwardHome';
import { AWARD_COPY } from '../src/award/awardCopy';
import { CHAPTERS, HERO_PLATES, PLATE_LABELS, plateImage, plateOffer } from '../src/award/plates';
import { AWARD_BASE, ap, isAwardPath } from '../src/award/paths';

const LANGS = ['en', 'ur', 'ar'] as const;
// Truth rules: no health claims, no same-day promise, no unverified origin words (owner items G11/G11b).
const FORBIDDEN = /\b(cures?|heals?|prevents?|treats?|immunity|diabetes|cancer|same[- ]day|iranian|chilean|kashmiri|organic|mountain)\b/i;

function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

function renderAward(lang: (typeof LANGS)[number]) {
  return renderToStaticMarkup(
    <ThemeProvider>
      <LanguageProvider initialLanguage={lang}>
        <CatalogProvider initialProducts={PRODUCTS}>
          <MerchandisingProvider>
            <ProductMediaProvider>
              <CartProvider>
                <StorefrontContentProvider>
                  <MemoryRouter initialEntries={[AWARD_BASE]}>
                    <Routes>
                      <Route path={AWARD_BASE} element={<AwardLayout />}>
                        <Route index element={<AwardHome />} />
                      </Route>
                    </Routes>
                  </MemoryRouter>
                </StorefrontContentProvider>
              </CartProvider>
            </ProductMediaProvider>
          </MerchandisingProvider>
        </CatalogProvider>
      </LanguageProvider>
    </ThemeProvider>,
  );
}

test('award preview lives on a hidden noindex route', () => {
  assert.equal(AWARD_BASE, '/preview/award');
  assert.equal(ap('/'), '/preview/award');
  assert.equal(ap('shop'), '/preview/award/shop');
  assert.ok(isAwardPath('/preview/award') && isAwardPath('/preview/award/shop') && !isAwardPath('/preview/awards'));
  const meta = routeMetadata('/preview/award', 'https://allbarka.com', PRODUCTS);
  assert.equal(meta.status, 200);
  assert.equal(meta.noindex, true);
  const app = fs.readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf8');
  assert.match(app, /path="preview\/award" element=\{<AwardLayout \/>\}/);
});

test('award copy is complete in EN/UR/AR and makes no unsupported claims', () => {
  const en = strings(AWARD_COPY.en);
  for (const lang of LANGS) {
    const all = strings(AWARD_COPY[lang]);
    assert.equal(all.length, en.length, `${lang} copy has every key`);
    for (const text of all) {
      assert.ok(text.trim().length > 0, `${lang} copy must be non-empty`);
      assert.doesNotMatch(text, FORBIDDEN, `${lang}: ${text}`);
    }
  }
});

test('every plate is a real catalogue product with a cut-out photo and a name in three languages', () => {
  const ids = new Set<string>([...HERO_PLATES, ...CHAPTERS.flatMap(c => c.plates)]);
  for (const id of ids) {
    assert.ok(PRODUCTS.some(p => p.id === id), `${id} is in the catalogue`);
    assert.ok(fs.existsSync(path.join(process.cwd(), 'public', plateImage(id))), `${id} cut-out exists`);
    for (const lang of LANGS) {
      const label = PLATE_LABELS[id]?.[lang];
      assert.ok(label && label.trim(), `${id} ${lang} label`);
      assert.doesNotMatch(label!, FORBIDDEN, `${id} ${lang} label`);
    }
  }
});

test('plates sell exactly like the catalogue: simple items add to bag, packaging and quotes open the product page', () => {
  const medjool = plateOffer(PRODUCTS.find(p => p.id === 'medjool-dates'));
  assert.equal(medjool.mode, 'add');
  assert.deepEqual(medjool.portions.map(p => [p.label, p.price]), Object.entries(PRODUCTS.find(p => p.id === 'medjool-dates')!.prices));
  assert.equal(plateOffer(PRODUCTS.find(p => p.id === 'bid-box-luxury-tin')).mode, 'options');
  assert.equal(plateOffer(PRODUCTS.find(p => p.id === 'bid-box-acrylic-royal')).mode, 'quote');
  const inactive = { ...PRODUCTS.find(p => p.id === 'pista')!, active: false };
  assert.equal(plateOffer(inactive).mode, 'unavailable');
  assert.equal(plateOffer(undefined).mode, 'unavailable');
});

test('award home renders the table, chapters and atelier in every language, and no reviews unless published', () => {
  for (const lang of LANGS) {
    const copy = AWARD_COPY[lang];
    const html = renderAward(lang);
    assert.match(html, /data-testid="award-root"/);
    assert.match(html, new RegExp(`dir="${lang === 'en' ? 'ltr' : 'rtl'}"`));
    assert.ok(html.includes(copy.hero.title[0]) && html.includes(copy.hero.title[1]), `${lang} headline`);
    assert.ok(html.includes(copy.hero.cta), `${lang} CTA`);
    for (const chapter of CHAPTERS) assert.ok(html.includes(`id="ab-ch-${chapter.id}"`), `${lang} chapter ${chapter.id}`);
    assert.ok(html.includes(copy.atelier.title), `${lang} atelier`);
    assert.ok(html.includes('Rs. 2,200'), `${lang} shows the catalogue price of Medjool dates`);
    assert.ok(html.includes('/images/award/plates/medjool-dates.webp'));
    assert.equal((html.match(/data-plate="/g) || []).length >= 6 + 16, true, `${lang} has the hero ring and chapter tables`);
    // Published-only reviews: with no approved reviews the section is absent.
    assert.doesNotMatch(html, /class="ab-reviews"/);
  }
});
