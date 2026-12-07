import variants from '../data/imageVariants.json';

/** Original path -> [phone copy width, original width]; written by scripts/images/make-variants.py. */
const VARIANTS = variants as unknown as Record<string, [number, number]>;

/** srcset for catalogue/home photos that have a 480 px copy, so phones download a quarter of the bytes. */
export function srcSetFor(src?: string | null): string | undefined {
  if (!src) return undefined;
  const clean = src.split(/[?#]/)[0];
  const entry = VARIANTS[clean];
  if (!entry) return undefined;
  const [small, full] = entry;
  return `${clean.replace(/\.webp$/i, `-${small}.webp`)} ${small}w, ${clean} ${full}w`;
}

/** Product card photo width: two columns on phones, three on tablets, ~300 px on desktop. */
export const CARD_IMAGE_SIZES = '(max-width: 640px) 46vw, (max-width: 1024px) 31vw, 300px';
