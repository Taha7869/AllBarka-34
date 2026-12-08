// Writes src/data/generated/catalog-seed-lean.json from src/data/products.ts (the source of truth).
// The browser's main bundle uses this lean copy; the full seed loads in the background.
// Run after editing products.ts:  npm run seed:build   (tests/catalog-seed-lean.test.ts fails if stale)
import fs from 'node:fs';
import { BID_BOX_PRODUCTS, NEW_PRODUCT_IDS, PRODUCTS } from '../../src/data/products';
import { leanSeedFrom } from '../../src/data/catalogSeedLean';

fs.mkdirSync('src/data/generated', { recursive: true });
const lean = leanSeedFrom(PRODUCTS, BID_BOX_PRODUCTS, NEW_PRODUCT_IDS);
fs.writeFileSync('src/data/generated/catalog-seed-lean.json', JSON.stringify(lean, null, 1) + '\n');
console.log(`lean seed: ${lean.products.length} products, ${lean.bidBoxes.length} bid boxes`);
