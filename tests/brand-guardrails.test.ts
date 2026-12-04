import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PRODUCTS } from '../src/data/products';
import { CELEBRATION_DESIGNS } from '../src/config/celebrations';

/**
 * Automated guardrails (blueprint Floors 1, 2 and 6): rules that used to live only in docs.
 * A failure here means a claim, a sacred text or a secret is about to ship.
 */

test('product data makes no certification or fake-discount claims', () => {
  for (const product of PRODUCTS) {
    for (const language of ['en', 'ur', 'ar'] as const) {
      const origin = String((product as any)[`origin_${language}`] ?? '');
      assert.doesNotMatch(origin, /certified|organic|سرٹیفائیڈ|معتمد/i, `${product.id} origin_${language}`);
      const tag = String((product as any)[`tag_${language}`] ?? '');
      assert.doesNotMatch(tag, /save\s*\d|%\s*off|\d+\s*%/i, `${product.id} tag_${language}`);
    }
  }
});

test('printed/disposable design collections carry no sacred text', () => {
  // Collection names are printed on sleeves, tags and inserts that get thrown away.
  const sacred = /بسم|﷽|اللہ|الله|allah|bismillah|qur'?an|قرآن|آیت|آية|kalma|کلمہ/i;
  for (const design of CELEBRATION_DESIGNS) {
    assert.doesNotMatch(String(design.name), sacred, design.slug);
    for (const colour of design.palette || []) assert.doesNotMatch(String(colour.name), sacred, `${design.slug} palette`);
  }
});

test('no private keys or provider secrets are committed in source, scripts or workflows', () => {
  const roots = ['src', 'scripts', 'n8n', 'server.ts', '.agents'];
  const patterns = [
    /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----(?:\\n|\s)+[A-Za-z0-9+/]{40,}/, // a real key body, not a redaction regex
    /\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}/, // OpenAI-style
    /\bgsk_[A-Za-z0-9]{24,}/, // Groq
    /\bsk-or-v1-[A-Za-z0-9]{24,}/, // OpenRouter
    /\bEAA[A-Za-z0-9]{40,}/, // Meta access token
  ];
  const files: string[] = [];
  const walk = (entry: string) => {
    if (!fs.existsSync(entry)) return;
    const stat = fs.statSync(entry);
    if (stat.isDirectory()) {
      for (const child of fs.readdirSync(entry)) if (child !== 'node_modules') walk(path.join(entry, child));
    } else if (/\.(ts|tsx|js|mjs|cjs|json|md|gs|ya?ml)$/.test(entry) && stat.size < 2_000_000) files.push(entry);
  };
  roots.forEach(walk);
  assert.ok(files.length > 50);
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    for (const pattern of patterns) assert.doesNotMatch(text, pattern, `${file} matches ${pattern}`);
  }
  for (const env of ['.env', '.env.local', '.env.production']) {
    assert.equal(fs.existsSync(env) && !fs.readFileSync('.gitignore', 'utf8').includes('.env*'), false, `${env} must stay ignored`);
  }
});

test('the home promise band promises nothing the dispatch rules cannot keep', () => {
  const band = fs.readFileSync('src/components/home/PromiseMarquee.tsx', 'utf8');
  assert.doesNotMatch(band, /same[- ]day|today|آج ہی|نفس اليوم/i);
});
