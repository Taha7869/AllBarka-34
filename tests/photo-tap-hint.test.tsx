import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import PhotoTapHint, { PHOTO_HINT_KEY } from '../src/components/home/PhotoTapHint';
import { LanguageProvider } from '../src/contexts/LanguageContext';

test('PhotoTapHint renders nothing on the server (client-only, zero layout shift)', () => {
  const html = renderToStaticMarkup(
    <LanguageProvider initialLanguage="en">
      <div className="relative"><PhotoTapHint /></div>
    </LanguageProvider>,
  );
  assert.equal(html, '<div class="relative"></div>');
});

test('PhotoTapHint uses the agreed storage key, three languages and a non-interactive overlay', () => {
  assert.equal(PHOTO_HINT_KEY, 'allbarka_photo_hint_seen');
  const src = fs.readFileSync('src/components/home/PhotoTapHint.tsx', 'utf8');
  for (const label of ['Tap to explore', 'Click to explore', 'تفصیل دیکھیں', 'اضغط للاستكشاف']) assert.ok(src.includes(label), label);
  assert.match(src, /pointer-events-none absolute inset-0/);
  assert.match(src, /aria-hidden="true"/);
  const css = fs.readFileSync('src/styles/cinematic.css', 'utf8');
  assert.match(css, /prefers-reduced-motion: reduce\)\s*\{\s*\.photo-tap-hint-ring \{ display: none; \}/);
});

test('PhotoTapHint sits only on home pantry cards, never on product cards', () => {
  const pantry = fs.readFileSync('src/components/SignatureCollectionsSection.tsx', 'utf8');
  assert.match(pantry, /\{index < 3 && <PhotoTapHint \/>\}/);
  assert.doesNotMatch(fs.readFileSync('src/components/ProductCard.tsx', 'utf8'), /PhotoTapHint/);
});
