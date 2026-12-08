// Product photo maps and getProductImage. Split from products.ts so the main bundle can show
// photos without the full catalogue seed (speed step 1d).
export const PRODUCT_IMAGE_PATHS: Record<string, string> = {
  // ── Nuts & Dried Fruits (real catalog images exist) ──────────────────────
  pista: '/images/generated/pistachios-catalog-v1.webp',
  kaju: '/images/generated/cashews-catalog-v1.webp',
  badam: '/images/generated/almonds-catalog-v1.webp',
  akhroot: '/images/generated/walnut-halves-catalog-v1.webp',
  'deal-1': '/images/generated/walnut-pistachio-duo-catalog-v1.webp',
  'deal-2': '/images/generated/almond-cashew-duo-catalog-v1.webp',
  khubani: '/images/generated/dried-apricots-catalog-v1.webp',
  alubukhara: '/images/generated/dried-plums-catalog-v1.webp',
  kishmish: '/images/generated/green-raisins-catalog-v1.webp',
  khajoor: '/images/generated/dark-dates-catalog-v1.webp',
  pumpkin_seeds: '/images/generated/pumpkin-seeds-catalog-v1.webp',
  chia_seeds: '/images/generated/chia-seeds-catalog-v1.webp',
  nimko: '/images/generated/lahori-nimko-catalog-v1.webp',
  chanay: '/images/generated/roasted-chanay-catalog-v1.webp',
  // ── Cold-Pressed Oils (editorial catalog imagery) ───────────────
  'oil-almond':      '/images/generated/oil-almond-catalog-v1.webp',
  'oil-blackseed':   '/images/generated/oil-blackseed-catalog-v1.webp',
  'oil-coconut':     '/images/generated/oil-coconut-catalog-v1.webp',
  'oil-castor':      '/images/generated/oil-castor-catalog-v1.webp',
  'oil-apricot':     '/images/generated/oil-apricot-catalog-v1.webp',
  'oil-sesame':      '/images/generated/oil-sesame-catalog-v1.webp',
  'oil-flaxseed':    '/images/generated/oil-flaxseed-catalog-v1.webp',
  'oil-walnut':      '/images/generated/oil-walnut-catalog-v1.webp',
  'oil-olive':       '/images/generated/oil-olive-catalog-v1.webp',
  'oil-onionseed':   '/images/generated/oil-onionseed-catalog-v1.webp',
  'oil-mustard':     '/images/generated/oil-mustard-catalog-v1.webp',
  'oil-hairblend':   '/images/generated/oil-hairblend-catalog-v1.webp',
  'oil-hairgrowth':  '/images/generated/oil-hairgrowth-catalog-v1.webp',
  // ── Desi Essentials (editorial catalog imagery) ─────────────────
  'org-ghee':        '/images/generated/org-ghee-catalog-v1.webp',
  'org-honey':       '/images/generated/org-honey-catalog-v1.webp',
  'org-panjeeri':    '/images/generated/org-panjeeri-catalog-v1.webp',
  'org-saffron':     '/images/generated/org-saffron-catalog-v1.webp',
  'org-shakkar':     '/images/generated/org-shakkar-catalog-v1.webp',
};

/**
 * Branded AllBarka pack shots (owner-approved 3-4 Dec 2026). They become the main photo; each product's
 * own photograph (`product.image`) stays as the next gallery photo, except single-cover additions.
 * Only products whose pack label matches the product are listed.
 */
export const BRANDED_PRODUCT_PHOTOS: Record<string, string> = {
  // 4 Dec 2026 master set: only photos whose pack label matches the product (kapra style for oils/jars).
  // Several ids are admin/draft products that live only in Firestore; the map brands them by id.
  'oil-coriander': '/images/branded-20261204/oils/oil-coriander-seed.webp',
  'oil-neem': '/images/branded-20261204/oils/oil-neem.webp',
  'oil-peanut': '/images/branded-20261204/oils/oil-peanut.webp',
  'oil-soybean': '/images/branded-20261204/oils/oil-soybean.webp',
  'honey-beri': '/images/branded-20261204/essentials/honey-beri-sidr.webp',
  'honey-phulai': '/images/branded-20261204/essentials/honey-phulai.webp',
  'org-honey': '/images/branded-20261204/essentials/honey-wild-forest.webp',
  'desi-gur': '/images/branded-20261204/essentials/desi-gur-jaggery.webp',
  'murabba-amla': '/images/branded-20261204/murabba/murabba-amla.webp',
  'murabba-bael': '/images/branded-20261204/murabba/murabba-bael.webp',
  'murabba-behi': '/images/branded-20261204/murabba/murabba-behi.webp',
  'gulkand': '/images/branded-20261204/murabba/murabba-gulkand.webp',
  'kishmish': '/images/branded-20261204/products/kishmish-green.webp',
  'pumpkin_seeds': '/images/branded-20261204/products/seeds-pumpkin-raw.webp',
  'afghan-figs': '/images/branded-20261204/products/dried-figs-pure.webp',
  'dates-mazafati': '/images/branded-20261204/products/dates-mazafati.webp',
  'medjool-dates': '/images/branded-20261204/products/dates-medjool.webp',
  'khubani': '/images/branded-20261204/products/khubani-apricots.webp',
  'chia_seeds': '/images/branded-20261204/products/seeds-chia.webp',
  'green-cardamom': '/images/branded-20261204/products/elaichi-cardamom.webp',
  'pista': '/images/branded-20261203/products/pista-roasted.webp',
  'kaju': '/images/branded-20261203/products/kaju-cashews.webp',
  'badam': '/images/branded-20261203/products/badam-almonds.webp',
  'akhroot': '/images/branded-20261203/products/akhroot-walnuts.webp',
  'alubukhara': '/images/branded-20261203/products/aloo-bukhara.webp',
  'chanay': '/images/branded-20261203/products/channe-roasted.webp',
  'org-ghee': '/images/branded-20261203/products/desi-ghee-jar.webp',
  'org-saffron': '/images/branded-20261203/products/saffron-jar.webp',
  'golden-raisins': '/images/branded-20261203/products/kishmish-raisins.webp',
  'ajwa-dates': '/images/branded-20261203/products/dates-ajwa.webp',
  'pine-nuts': '/images/branded-20261203/products/chilgoza-pine-nuts.webp',
};

export const getProductImage = (p: { image?: string | null; imageName?: string | null; id: string }): string => {
  if (BRANDED_PRODUCT_PHOTOS[p.id]) return BRANDED_PRODUCT_PHOTOS[p.id];
  if (PRODUCT_IMAGE_PATHS[p.id]) return PRODUCT_IMAGE_PATHS[p.id];
  if (p.imageName && p.imageName.startsWith('/')) return p.imageName;
  if (p.imageName && p.imageName.startsWith('products/')) return `/images/${p.imageName}`;
  if (p.image && p.image.startsWith('/')) return p.image;
  return '/images/product-placeholder.svg';
};
