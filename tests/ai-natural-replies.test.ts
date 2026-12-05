import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OPENING_TEMPLATES,
  renderDeterministicCommercialAnswer,
  sanitizeConversationalProse,
} from '../src/lib/aiBuddyResolution';
import { PRODUCTS } from '../src/data/products';

const catalog = PRODUCTS;

test('safe, natural model wording is shown instead of a fixed template', () => {
  const reply = renderDeterministicCommercialAnswer({
    answer: { conversationalOpening: 'Shaadi ke liye bid boxes behtareen rehte hain. Aap ka budget kya hai aur kitne mehmaan hon ge?' },
    catalog,
    userText: 'shaadi ke liye kuch batao',
  });
  assert.match(reply, /Shaadi ke liye bid boxes behtareen rehte hain/);
  assert.match(reply, /kitne mehmaan hon ge\?/);
  for (const template of Object.values(OPENING_TEMPLATES.greeting_general)) assert.ok(!reply.includes(template));
});

test('every claim-bearing sentence is removed; prices still come only from the catalogue', () => {
  const reply = renderDeterministicCommercialAnswer({
    answer: {
      conversationalOpening:
        'Our almonds make a lovely gift. They are only Rs. 900 today! Delivery tomorrow guaranteed. They are certified organic. Order at https://evil.example now.',
      selectedProducts: [{ productId: 'badam', variantLabel: null as any }],
    },
    catalog,
    userText: 'almonds',
  });
  assert.match(reply, /Our almonds make a lovely gift\./);
  for (const banned of ['Rs. 900', 'tomorrow', 'certified', 'evil.example']) assert.ok(!reply.includes(banned), banned);
  const badam = catalog.find(p => p.id === 'badam')!;
  const anyCatalogPrice = Object.values(badam.prices).find(price => price > 0)!;
  assert.ok(reply.includes(anyCatalogPrice.toLocaleString('en-PK')) || reply.includes(String(anyCatalogPrice)), 'catalogue price line rendered');
});

test('when nothing safe is left, the approved opening is used (no empty or half sentences)', () => {
  const reply = renderDeterministicCommercialAnswer({
    answer: { conversationalOpening: 'We will deliver tomorrow without fail! Ajwa is free!', reply: 'Hum kal pakka deliver kar dein ge free mein!' },
    catalog,
    userText: 'hello',
  });
  assert.ok(!/tomorrow|free|kal pakka/i.test(reply));
  assert.ok(reply.trim().length > 20);
});

test('sanitizer: abbreviations cannot split a price out of its sentence; origins and medical claims are dropped', () => {
  assert.equal(sanitizeConversationalProse('Ajwa Dates and Almonds are Rs. 1000 per kg each.'), '');
  assert.equal(sanitizeConversationalProse('Our Ajwa dates come from Madinah.'), '');
  assert.equal(sanitizeConversationalProse('This honey cures diabetes. It pairs beautifully with warm milk at night.'), 'It pairs beautifully with warm milk at night.');
  assert.equal(sanitizeConversationalProse('Dates are naturally cured and soft, a family favourite.'), 'Dates are naturally cured and soft, a family favourite.');
  assert.equal(sanitizeConversationalProse('شادی کے لیے خشک میوہ جات کا تحفہ بہت خوبصورت لگتا ہے۔ کل تک ڈیلیوری ہو جائے گی۔'), 'شادی کے لیے خشک میوہ جات کا تحفہ بہت خوبصورت لگتا ہے۔');
  assert.equal(sanitizeConversationalProse('Visit https://x.example for 20% off.'), '');
  assert.equal(sanitizeConversationalProse('Hi!'), '');
  assert.equal(sanitizeConversationalProse(42 as any), '');
});
