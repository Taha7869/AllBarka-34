// Node (tests, server render): the real home sections, synchronously, so renderToStaticMarkup keeps
// the full home markup. Same exports as homeSections.browser.tsx (package.json #home-sections).
export { default as SignatureCollectionsSection } from '../SignatureCollectionsSection';
export { default as HouseSelectionsSection } from '../HouseSelectionsSection';
export { default as GiftingAtelierSection } from '../GiftingAtelierSection';
export { default as PatronVoicesSection } from '../PatronVoicesSection';
export { default as BarakahStoryBand } from './BarakahStoryBand';
export { default as GiftLuckWidget } from '../GiftLuckWidget';

export function preloadHomeSections(): void {}
