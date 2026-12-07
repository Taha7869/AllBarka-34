import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, Plus } from 'lucide-react';
import SEO from '../../components/SEO';
import HomeConciergeSection from '../../components/HomeConciergeSection';
import PatronVoicesSection from '../../components/PatronVoicesSection';
import { usePublishedReviews } from '../../contexts/StorefrontContentContext';
import { useCatalogProducts } from '../../contexts/CatalogContext';
import { useLanguage, type LanguageCode } from '../../contexts/LanguageContext';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { PRODUCTS } from '../../data/products';
import type { Product } from '../../types';
import { awardCopy } from '../awardCopy';
import { CHAPTERS, HERO_PLATES, formatRs, plateImage, plateLabel, plateOffer, type PlateOffer } from '../plates';
import { scrollToSection } from '../useSmoothScroll';
import { useAwardContext } from '../AwardLayout';
import { ap } from '../paths';

/** Ring seats round the seal (degrees), the scattered start of each bowl (share of the stage) and its tilt. */
const ANGLES = [-90, -30, 30, 90, 150, 210];
const START: Array<[number, number]> = [[-0.3, -0.33], [0.35, -0.27], [0.4, 0.21], [0.1, 0.27], [-0.32, 0.23], [-0.4, -0.17]];
const TILT = [-22, 16, 28, -14, 20, -28];

type Gsap = typeof import('gsap').default;
type Trigger = typeof import('gsap/ScrollTrigger').ScrollTrigger;
async function loadMotion(): Promise<{ gsap: Gsap; ScrollTrigger: Trigger }> {
  const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  gsap.registerPlugin(ScrollTrigger);
  return { gsap, ScrollTrigger };
}

function openingDelay() {
  const state = typeof document !== 'undefined' ? document.documentElement.dataset.opening : undefined;
  return state === 'running' || state === 'lifting' ? 1.7 : 0.15;
}

function priceText(offer: PlateOffer, language: LanguageCode) {
  if (!offer.minPrice) return '';
  const from = awardCopy(language).sheet.from;
  return language === 'ur' ? `${formatRs(offer.minPrice)} ${from}` : `${from} ${formatRs(offer.minPrice)}`;
}

function useLiveProducts() {
  const catalog = useCatalogProducts();
  return useMemo(() => {
    const byId = new Map<string, Product>();
    for (const p of PRODUCTS) byId.set(p.id, p);
    for (const p of catalog) byId.set(p.id, p);
    return byId;
  }, [catalog]);
}

export default function AwardHome() {
  const { language } = useLanguage();
  const copy = awardCopy(language);
  const reduced = usePrefersReducedMotion();
  const { openPlate, openAtelier } = useAwardContext() || ({} as ReturnType<typeof useAwardContext>);
  const reviews = usePublishedReviews();
  const products = useLiveProducts();
  const rootRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const heroPlates = HERO_PLATES.map(id => {
    const product = products.get(id);
    return { id, name: plateLabel(id, language, product), offer: plateOffer(product) };
  });

  // Hero: as the page scrolls, the bowls leave the edges of the cloth and settle round the barkat seal.
  useEffect(() => {
    const hero = heroRef.current;
    const stage = stageRef.current;
    if (reduced || !hero || !stage) return;
    let disposed = false;
    let ctx: { revert: () => void } | null = null;
    const reveal = () => {
      hero.setAttribute('data-ready', 'true');
      // Lets the index.html lid-lift opener part once the table is ready (it waits for this on the live home).
      window.dispatchEvent(new Event('allbarka:hero-ready'));
    };
    const fallback = window.setTimeout(() => { hero.setAttribute('data-motion', 'off'); reveal(); }, 2600);
    loadMotion().then(({ gsap, ScrollTrigger }) => {
      if (disposed) return;
      ctx = gsap.context(() => {
        const head = hero.querySelector<HTMLElement>('.ab-hero__head')!;
        const flies = gsap.utils.toArray<HTMLElement>('.ab-fly', hero);
        const centre = (el: HTMLElement) => {
          const r = el.getBoundingClientRect();
          const s = stage.getBoundingClientRect();
          return { x: r.left + r.width / 2 - (s.left + s.width / 2), y: r.top + r.height / 2 - (s.top + s.height / 2) };
        };
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: 0.9, invalidateOnRefresh: true },
        });
        const headEnd = parseFloat(getComputedStyle(head).getPropertyValue('--ab-head-end')) || 0.42;
        tl.fromTo(head, { y: () => stage.clientHeight / 2 - (head.offsetTop + head.offsetHeight / 2), scale: 1 }, { y: 0, scale: headEnd, ease: 'power2.inOut', duration: 0.5 }, 0);
        tl.fromTo(hero.querySelector('.ab-cue'), { opacity: 1 }, { opacity: 0, duration: 0.12 }, 0);
        tl.fromTo(hero.querySelector('.ab-hero__sub'), { opacity: 1 }, { opacity: 0, duration: 0.16 }, 0);
        flies.forEach((el, i) => {
          const seat = el.parentElement as HTMLElement;
          const [sx, sy] = START[i % START.length];
          tl.fromTo(el,
            { x: () => sx * stage.clientWidth - centre(seat).x, y: () => sy * stage.clientHeight - centre(seat).y, rotate: TILT[i % TILT.length], scale: 0.74 },
            { x: 0, y: 0, rotate: 0, scale: 1, ease: 'power3.inOut', duration: 0.55 },
            0.02 + i * 0.035);
        });
        tl.fromTo(hero.querySelector('.ab-table-edge'), { opacity: 0, scale: 0.84 }, { opacity: 1, scale: 1, duration: 0.24 }, 0.42);
        tl.fromTo(hero.querySelector('.ab-seal'), { opacity: 0, scale: 0.55, rotate: -25 }, { opacity: 1, scale: 1, rotate: 0, ease: 'back.out(1.5)', duration: 0.24 }, 0.46);
        tl.fromTo(gsap.utils.toArray('.ab-plate__label', hero), { opacity: 0, y: 10 }, { opacity: 1, y: 0, stagger: 0.025, duration: 0.14 }, 0.66);
        tl.to({}, { duration: 0.12 });
        gsap.from(hero.querySelectorAll('.ab-hero__eyebrow, .ab-hero__title span'), { yPercent: 70, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: 0.09, delay: openingDelay() });
        if (typeof document !== 'undefined' && document.fonts?.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
      }, hero);
      window.clearTimeout(fallback);
      reveal();
    }).catch(() => { hero.setAttribute('data-motion', 'off'); reveal(); });
    return () => { disposed = true; window.clearTimeout(fallback); ctx?.revert(); };
  }, [reduced, language]);

  // Chapters, standards and atelier: each table sets itself once as it comes into view.
  useEffect(() => {
    const root = rootRef.current;
    if (reduced || !root) return;
    let disposed = false;
    let ctx: { revert: () => void } | null = null;
    loadMotion().then(({ gsap, ScrollTrigger }) => {
      if (disposed) return;
      ctx = gsap.context(() => {
        const dishes = gsap.utils.toArray<HTMLElement>('.ab-dish', root);
        gsap.set(dishes, { opacity: 0, y: 90, rotate: (i: number) => (i % 2 ? 7 : -7) });
        ScrollTrigger.batch(dishes, {
          start: 'top 92%',
          once: true,
          onEnter: batch => { gsap.to(batch, { opacity: 1, y: 0, rotate: 0, duration: 1.15, ease: 'expo.out', stagger: 0.09 }); },
        });
        gsap.utils.toArray<HTMLElement>('.ab-chapter__num', root).forEach(el => {
          gsap.fromTo(el, { yPercent: 16 }, { yPercent: -16, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
        });
        gsap.utils.toArray<HTMLElement>('.ab-standards__line > span', root).forEach(el => {
          gsap.fromTo(el, { yPercent: 110 }, { yPercent: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
        });
        const box = root.querySelector('.ab-atelier__media img');
        if (box) gsap.fromTo(box, { rotate: -7, y: 70 }, { rotate: 5, y: -70, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true } });
      }, root);
    }).catch(() => {});
    return () => { disposed = true; ctx?.revert(); };
  }, [reduced, language]);

  return (
    <div ref={rootRef} data-testid="award-home">
      <SEO title="AllBarka preview" description="Private preview of the next AllBarka storefront." canonicalPath={ap('/')} noindex={true} />

      <section ref={heroRef} className={`ab-hero${reduced ? ' ab-hero--static' : ''}`} data-ready={reduced ? 'true' : 'false'} aria-labelledby="ab-hero-title">
        <div ref={stageRef} className="ab-stage">
          <div className="ab-cloth" aria-hidden="true" />
          <div className="ab-hero__head">
            <p className="ab-eyebrow ab-hero__eyebrow">{copy.hero.eyebrow}</p>
            <h1 id="ab-hero-title" className="ab-display ab-hero__title"><span>{copy.hero.title[0]}</span><span>{copy.hero.title[1]}</span></h1>
            <p className="ab-hero__sub">{copy.hero.sub}</p>
          </div>
          <div className="ab-ring">
            <div className="ab-ring__origin">
              <div className="ab-table-edge" aria-hidden="true" />
              <div className="ab-seal" aria-hidden="true">
                <svg className="ab-seal__ring" viewBox="0 0 200 200" aria-hidden="true" direction="ltr" style={{ direction: 'ltr' }}>
                  <defs><path id="ab-seal-path" d="M100,100 m-86,0 a86,86 0 1,1 172,0 a86,86 0 1,1 -172,0" /></defs>
                  <text fill="#C7982F" style={{ font: '500 8.6px Inter, sans-serif', letterSpacing: '3.2px' }}>
                    <textPath href="#ab-seal-path">MEHMAAN · IFTAR · SHAADI · TOHFA · LAHORE · ALLBARKA · </textPath>
                  </text>
                </svg>
                <span>
                  <span className="ab-seal__word" lang="ur">برکت</span>
                  <span className="ab-seal__latin">Barkat</span>
                </span>
              </div>
              {heroPlates.map((plate, i) => {
                const a = (ANGLES[i] * Math.PI) / 180;
                const x = Math.cos(a);
                const y = Math.sin(a);
                const d = (y + 1) / 2;
                const price = priceText(plate.offer, language);
                return (
                  <div key={plate.id} className="ab-plate" style={{ '--x': x.toFixed(4), '--y': y.toFixed(4), '--d': d.toFixed(3), '--z': Math.round(d * 10) + 2 } as React.CSSProperties}>
                    <div className="ab-fly">
                      <button type="button" onClick={() => openPlate?.(plate.id)} aria-label={price ? `${plate.name}, ${price}` : plate.name} data-plate={plate.id}>
                        <img src={plateImage(plate.id)} alt="" width={400} height={400} decoding="async" fetchPriority={i < 2 ? 'high' : 'auto'} />
                        <span className="ab-plate__label" aria-hidden="true">
                          <span className="ab-plate__name">{plate.name}</span>
                          {price && <bdi className="ab-plate__price" dir={language === 'ur' ? 'rtl' : 'ltr'}>{price}</bdi>}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="ab-hero__foot">
            <p className="ab-cue" aria-hidden="true"><i />{copy.hero.cue}</p>
            <button type="button" className="ab-btn" onClick={() => scrollToSection('#ab-chapters')}>{copy.hero.cta}<ArrowDown size={16} aria-hidden="true" /></button>
            <button type="button" className="ab-link" onClick={() => openAtelier?.()}>{copy.hero.secondary}</button>
          </div>
        </div>
      </section>

      <div id="ab-chapters">
        {CHAPTERS.map((chapter, index) => {
          const text = copy.chapters[chapter.id];
          const dishes = chapter.plates
            .map(id => ({ id, product: products.get(id) }))
            .map(item => ({ ...item, offer: plateOffer(item.product) }))
            .filter(item => item.offer.mode !== 'unavailable');
          if (!dishes.length) return null;
          return (
            <section key={chapter.id} id={`ab-ch-${chapter.id}`} className={`ab-chapter ab-tone-${chapter.tone}`} aria-labelledby={`ab-ch-${chapter.id}-t`}>
              <header className="ab-chapter__head">
                <span className="ab-chapter__num" aria-hidden="true">{`0${index + 1}`}</span>
                <div>
                  <p className="ab-eyebrow">{text.kicker}</p>
                  <h2 id={`ab-ch-${chapter.id}-t`} className="ab-display ab-chapter__title">{text.title}</h2>
                  <p className="ab-chapter__text">{text.text}</p>
                </div>
              </header>
              <div className="ab-table" data-count={dishes.length}>
                {dishes.map(({ id, product, offer }) => {
                  const name = plateLabel(id, language, product);
                  const price = priceText(offer, language);
                  return (
                    <button key={id} type="button" className="ab-dish" onClick={() => openPlate?.(id)} aria-label={price ? `${name}, ${price}` : name} data-plate={id}>
                      <img src={plateImage(id)} alt="" width={640} height={512} loading="lazy" decoding="async" />
                      <span className="ab-dish__name">{name}</span>
                      <span className="ab-dish__meta">
                        {price && <bdi dir={language === 'ur' ? 'rtl' : 'ltr'}>{price}</bdi>}
                        <span className="ab-dish__plus" aria-hidden="true"><Plus size={18} strokeWidth={1.6} /></span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <ChapterNav language={language} />

      <section className="ab-atelier ab-tone-cream" aria-labelledby="ab-atelier-t">
        <div className="ab-atelier__grid">
          <div>
            <p className="ab-eyebrow">{copy.atelier.eyebrow}</p>
            <h2 id="ab-atelier-t" className="ab-display ab-atelier__title">{copy.atelier.title}</h2>
            <ol className="ab-steps">
              {copy.atelier.steps.map((step, i) => <li key={step}><b>{`0${i + 1}`}</b><span>{step}</span></li>)}
            </ol>
            <button type="button" className="ab-btn" onClick={() => openAtelier?.()}>{copy.atelier.cta}</button>
          </div>
          <div className="ab-atelier__media">
            <img src={plateImage('bundle-gold-hamper')} alt="" width={820} height={699} loading="lazy" decoding="async" />
          </div>
        </div>
      </section>

      <section className="ab-standards" aria-labelledby="ab-standards-t">
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <p id="ab-standards-t" className="ab-eyebrow">{copy.standards.eyebrow}</p>
        </div>
        <ol className="ab-standards__list">
          {copy.standards.lines.map((line, i) => (
            <li key={line}>
              <span className="ab-standards__no" aria-hidden="true">{`0${i + 1}`}</span>
              <p className="ab-display ab-standards__line"><span>{line}</span></p>
              <p className="ab-standards__detail">{copy.standards.details[i]}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="ab-concierge ab-tone-cream" aria-label={copy.concierge.eyebrow}>
        <HomeConciergeSection />
      </section>

      {reviews.length > 0 && (
        <div className="ab-reviews">
          <PatronVoicesSection reviews={reviews} />
        </div>
      )}
    </div>
  );
}

function ChapterNav({ language }: { language: LanguageCode }) {
  const copy = awardCopy(language);
  const [active, setActive] = useState<string>('');
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const sections = CHAPTERS.map(c => document.getElementById(`ab-ch-${c.id}`)).filter((el): el is HTMLElement => Boolean(el));
    const spy = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) setActive(entry.target.id); }), { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(el => spy.observe(el));
    const wrap = document.getElementById('ab-chapters');
    const show = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.02 });
    if (wrap) show.observe(wrap);
    return () => { spy.disconnect(); show.disconnect(); };
  }, []);
  return (
    <nav className="ab-chapnav" data-visible={visible ? 'true' : 'false'} aria-label={copy.chapterNav}>
      {CHAPTERS.map((chapter, i) => (
        <button key={chapter.id} type="button" aria-current={active === `ab-ch-${chapter.id}` ? 'true' : undefined} onClick={() => scrollToSection(`#ab-ch-${chapter.id}`)}>
          <i aria-hidden="true" />{`0${i + 1} ${copy.chapters[chapter.id].kicker}`}
        </button>
      ))}
    </nav>
  );
}
