import React, { useEffect, useRef, useState } from 'react';
import MehrabFrame from './MehrabFrame';
import { BRANDED_IMAGERY, brandedAlt } from '../../config/brandedImagery';
import { Link } from 'react-router-dom';
import { useLanguage, type LanguageCode } from '../../contexts/LanguageContext';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

/**
 * "Named for barakah": the brand-meaning chapter of the home page.
 * The word برکت (Noto Nastaliq Urdu outlines, OFL) draws itself in gold the first time it scrolls into view,
 * then fills; the four steps are the honest journey from harvest to dastarkhwan (a real sequence, so numbered).
 * No sacred text is used here; the brand word and its plain meaning only.
 */
export const BARKAT_VIEWBOX = '0 0 2011 1777';
export const BARKAT_PATHS = [
  "M490 1112Q476 1097 462 1084Q447 1072 434 1060Q420 1048 407 1038V1029Q414 1019 426 1004Q438 990 452 975Q465 960 476 948Q488 937 494 933H503Q527 948 544 962Q562 975 571 989Q582 975 596 960Q610 944 623 932Q636 919 642 915H650Q690 940 710 960Q729 979 729 999Q729 1018 709 1042Q689 1065 649 1094H640Q623 1077 607 1062Q591 1048 577 1036Q561 1068 499 1112Z",
  "M327 1630Q248 1630 183 1616Q118 1601 79 1562Q40 1524 40 1453Q40 1392 65 1307L95 1312Q94 1321 94 1329Q94 1337 94 1344Q94 1382 109 1406Q124 1429 155 1443Q192 1458 251 1462Q310 1466 393 1466Q462 1466 535 1458Q608 1450 678 1436Q747 1421 806 1402Q866 1383 908 1362Q951 1340 988 1310Q1025 1281 1045 1255Q1053 1244 1062 1233Q1070 1222 1078 1211Q1087 1199 1098 1193Q1108 1187 1121 1187Q1141 1187 1158 1197Q1176 1207 1199 1207Q1213 1207 1220 1219Q1228 1231 1228 1246Q1228 1279 1208 1296Q1187 1313 1166 1313Q1146 1313 1132 1307Q1117 1301 1107 1296Q1097 1290 1087 1290Q1077 1290 1067 1300Q1057 1310 1040 1338Q1002 1402 960 1447Q917 1492 870 1518Q817 1547 750 1568Q683 1590 610 1604Q539 1617 466 1624Q393 1630 327 1630Z",
  "M1166 1314Q1158 1314 1148 1305Q1137 1296 1137 1275Q1137 1254 1146 1239Q1155 1224 1170 1216Q1184 1208 1199 1208Q1223 1208 1238 1183Q1252 1160 1258 1115Q1260 1103 1262 1078Q1264 1052 1266 1014Q1268 975 1270 923Q1272 871 1274 807Q1276 752 1290 682Q1305 612 1341 534Q1358 496 1390 456Q1423 417 1469 374Q1516 330 1562 288Q1607 247 1653 207Q1683 180 1707 159Q1731 138 1749 122Q1767 107 1777 97L1832 40L1841 44Q1840 50 1837 59Q1834 68 1830 80Q1827 91 1822 105Q1816 119 1810 136Q1793 156 1772 178Q1752 200 1728 224Q1703 247 1675 272Q1647 298 1615 325Q1561 371 1512 416Q1462 461 1417 507Q1397 528 1387 542Q1377 555 1372 568Q1367 581 1361 601Q1359 609 1356 636Q1353 663 1351 708Q1350 742 1350 786Q1349 829 1344 883Q1338 955 1331 1004Q1324 1054 1314 1094Q1304 1134 1287 1178Q1269 1226 1249 1256Q1229 1286 1208 1300Q1187 1314 1166 1314Z",
  "M1426 1650 1422 1628Q1448 1611 1482 1588Q1515 1565 1548 1540Q1582 1515 1610 1492Q1638 1470 1654 1454Q1665 1443 1674 1432Q1682 1420 1690 1407Q1699 1394 1706 1380Q1737 1322 1764 1294Q1791 1266 1832 1250Q1852 1242 1865 1238Q1878 1234 1883 1234Q1901 1234 1901 1259Q1901 1282 1886 1298Q1870 1315 1854 1321Q1820 1333 1799 1344Q1778 1355 1764 1370Q1751 1384 1739 1406Q1727 1428 1712 1464Q1693 1507 1676 1537Q1660 1567 1646 1584Q1633 1591 1614 1598Q1595 1606 1574 1613Q1532 1626 1489 1636Q1446 1647 1426 1650Z",
  "M1880 1737Q1866 1722 1852 1709Q1838 1696 1824 1684Q1811 1672 1797 1662V1654Q1804 1644 1816 1630Q1827 1615 1840 1600Q1854 1585 1866 1574Q1878 1562 1884 1558H1893Q1932 1583 1952 1602Q1971 1622 1971 1642Q1971 1660 1950 1684Q1930 1707 1888 1737Z",
  "M1719 1417Q1704 1417 1704 1402Q1704 1397 1706 1390Q1707 1384 1711 1375Q1716 1363 1725 1346Q1734 1330 1748 1306Q1756 1293 1767 1280Q1778 1267 1791 1255Q1805 1243 1827 1229Q1849 1215 1879 1198Q1899 1187 1911 1170Q1923 1153 1932 1119L1961 1124Q1952 1171 1941 1208Q1930 1246 1910 1273Q1897 1292 1880 1306Q1862 1320 1838 1330Q1797 1346 1774 1364Q1752 1381 1740 1405Q1734 1417 1719 1417Z",
];

interface StoryCopy {
  heading: string;
  lead: string;
  steps: Array<{ title: string; text: string }>;
  link: string;
  wordLabel: string;
}

const COPY: Record<LanguageCode, StoryCopy> = {
  en: {
    heading: 'Named for barakah.',
    lead: 'Al-barakah is the blessing Allah places in what is earned honestly and shared with care. Our work is to carry it, cleanly, from the harvest to your dastarkhwan.',
    steps: [
      { title: 'Rizq', text: 'Every harvest is rizq from Allah, grown by farmers’ hands.' },
      { title: 'Chhanti', text: 'Sorted by hand in Lahore: whole pieces, even sizes.' },
      { title: 'Imaandari', text: 'Honest weight, clear prices and sealed packs.' },
      { title: 'Dastarkhwan', text: 'Packed to order, for your table or as a gift.' },
    ],
    link: 'Read the AllBarka story',
    wordLabel: 'Barakat, the Urdu word for blessing, in calligraphy',
  },
  ur: {
    heading: 'البرکہ، یعنی برکت۔',
    lead: 'برکت وہ نعمت ہے جو اللہ تعالیٰ ایمانداری سے کمائی اور محبت سے بانٹی گئی چیز میں رکھتا ہے۔ ہمارا کام اسے صاف ستھرے طریقے سے فصل سے آپ کے دسترخوان تک پہنچانا ہے۔',
    steps: [
      { title: 'رزق', text: 'ہر فصل اللہ کا رزق ہے، کسانوں کے ہاتھوں سے اُگی ہوئی۔' },
      { title: 'چھانٹی', text: 'لاہور میں ہاتھ سے چھانٹی: ثابت دانے، ایک جیسا سائز۔' },
      { title: 'ایمانداری', text: 'پورا وزن، صاف قیمت اور سیل شدہ پیکنگ۔' },
      { title: 'دسترخوان', text: 'آرڈر پر تیار، آپ کے دسترخوان یا تحفے کے لیے۔' },
    ],
    link: 'البرکہ کی کہانی پڑھیں',
    wordLabel: 'لفظ برکت، خطاطی میں',
  },
  ar: {
    heading: 'البركة… اسمٌ ومعنى.',
    lead: 'البركة نعمةٌ يضعها الله فيما يُكسب بأمانة ويُقدَّم بمحبة. وعملنا أن نحملها نقيّةً من الحصاد إلى مائدتك.',
    steps: [
      { title: 'الرزق', text: 'كل حصادٍ رزقٌ من الله، زرعته أيدي المزارعين.' },
      { title: 'الفرز', text: 'فرزٌ يدوي في لاهور: حبات كاملة وأحجام متقاربة.' },
      { title: 'الأمانة', text: 'وزنٌ وافٍ وسعرٌ واضح وتغليفٌ محكم.' },
      { title: 'المائدة', text: 'يُجهَّز عند الطلب، لمائدتك أو هديةً لمن تحب.' },
    ],
    link: 'اقرأ قصة البركة',
    wordLabel: 'كلمة «بركت» بالخط النستعليقي',
  },
};

export default function BarakahStoryBand() {
  const { language, isRtl } = useLanguage();
  const copy = COPY[language] || COPY.en;
  const reducedMotion = usePrefersReducedMotion();
  const inkRef = useRef<SVGSVGElement | null>(null);
  const [drawn, setDrawn] = useState(false);

  // Scroll-drawn: the word's outline follows the reader's scroll (GSAP core sets
  // per-stroke progress), then fills with gilt and locks once fully drawn.
  const [scrubbing, setScrubbing] = useState(false);
  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') {
      setDrawn(true);
      return;
    }
    const ink = inkRef.current;
    if (!ink) {
      setDrawn(true);
      return;
    }
    const paths = Array.from(ink.querySelectorAll<SVGPathElement>('path'));
    const count = Math.max(1, paths.length);
    // Plain style writes (no GSAP) keep this section's code off the home page's first load.
    const clamp = (value: number) => Math.min(1, Math.max(0, value));
    let frame = 0;
    let done = false;
    setScrubbing(true);
    const update = () => {
      const rect = ink.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // 0 when the word's top enters at 92% of the viewport, 1 when it reaches 38%.
      const progress = clamp((vh * 0.92 - rect.top) / (vh * 0.54));
      const fill = clamp((progress - 0.72) / 0.28);
      paths.forEach((path, index) => {
        const local = clamp((progress - (index / count) * 0.32) / 0.62);
        path.style.strokeDashoffset = String(1 - local);
        path.style.fillOpacity = String(fill);
        path.style.strokeOpacity = String(1 - fill * 0.7);
      });
      if (progress >= 1 && !done) {
        done = true;
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        setDrawn(true);
      }
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reducedMotion]);

  const headingClass =
    language === 'ur'
      ? 'font-urdu text-[1.75rem] sm:text-[2.2rem] lg:text-[2.6rem] leading-[1.9]'
      : language === 'ar'
        ? 'font-arabic text-[1.9rem] sm:text-[2.4rem] lg:text-[2.9rem] leading-[1.45]'
        : 'chapter-title text-[2.3rem] sm:text-[3rem] lg:text-[3.6rem]';
  const stepTitleClass =
    language === 'ur'
      ? 'font-urdu text-[1.15rem] leading-[1.9]'
      : language === 'ar'
        ? 'font-arabic text-[1.25rem] leading-[1.5]'
        : 'chapter-title text-[1.35rem] sm:text-[1.5rem]';

  return (
    <section
      dir={isRtl ? 'rtl' : 'ltr'}
      aria-labelledby="barakah-story-heading"
      data-testid="barakah-story-band"
      className="barakah-band relative w-full overflow-hidden bg-[#042821] py-16 text-[#FDFBF7] sm:py-24"
    >
      <div aria-hidden="true" className="hero-grain pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" />
      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:px-10">
        <div className="flex justify-center lg:col-span-5 lg:justify-start">
          <svg
            ref={inkRef}
            viewBox={BARKAT_VIEWBOX}
            role="img"
            aria-label={copy.wordLabel}
            className={`barakah-ink w-[min(62vw,240px)] sm:w-[280px] lg:w-[380px] ${drawn ? 'is-drawn' : ''} ${scrubbing ? 'is-scrub' : ''}`}
          >
            <defs>
              <linearGradient id="barakah-gilt" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F7DE9C" />
                <stop offset="45%" stopColor="#D4AF37" />
                <stop offset="100%" stopColor="#9C7420" />
              </linearGradient>
            </defs>
            {BARKAT_PATHS.map((d, index) => (
              <path key={index} d={d} pathLength={1} style={{ '--ink-i': index } as React.CSSProperties} />
            ))}
          </svg>
        </div>

        <div className="lg:col-span-7">
          <h2 id="barakah-story-heading" lang={language} dir="auto" className={`[text-wrap:balance] ${headingClass}`}>
            {copy.heading}
          </h2>
          <p dir="auto" className="mt-4 max-w-[36rem] text-[15px] leading-relaxed text-[#F2ECE2]/82 sm:text-base">
            {copy.lead}
          </p>
          <ol className="mt-10 grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2 xl:grid-cols-4">
            {copy.steps.map((step, index) => (
              <li key={step.title} className="border-t border-[#C7982F]/40 pt-4">
                <span aria-hidden="true" className="chapter-title block text-[1.05rem] text-[#E4C783]">
                  {index + 1}
                </span>
                <span lang={language} dir="auto" className={`mt-2 block text-[#FDFBF7] ${stepTitleClass}`}>
                  {step.title}
                </span>
                <span dir="auto" className="mt-1.5 block text-[13.5px] leading-snug text-[#F2ECE2]/75">
                  {step.text}
                </span>
              </li>
            ))}
          </ol>
          <figure className="barakah-band-photo mt-10">
            <MehrabFrame width={16} height={9} lineInset={0.035}>
              <img src={BRANDED_IMAGERY.handGrading.src800} srcSet={BRANDED_IMAGERY.handGrading.srcSet} sizes="(max-width: 1023px) 92vw, 50vw"
                width={1600} height={900} alt={brandedAlt(BRANDED_IMAGERY.handGrading, language)} loading="lazy" decoding="async"
                className="absolute inset-0 h-full w-full object-cover" />
            </MehrabFrame>
          </figure>
          <Link
            to="/story"
            className="mt-10 inline-flex min-h-[44px] items-center text-sm font-semibold text-[#E4C783] underline decoration-[#E4C783]/50 underline-offset-[6px] transition-colors hover:text-[#FDFBF7] hover:decoration-[#FDFBF7] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E4C783]"
          >
            <span dir="auto">{copy.link}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
