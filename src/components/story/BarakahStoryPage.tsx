import React from 'react';
import { BRANDED_IMAGERY, brandedAlt } from '../../config/brandedImagery';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage, type LanguageCode } from '../../contexts/LanguageContext';
import { STORE_CONFIG } from '../../config/store';
import SEO from '../SEO';
import { BARKAT_PATHS, BARKAT_VIEWBOX } from '../home/BarakahStoryBand';

/**
 * /story — what AllBarka means and what customers can hold us to.
 * Truth rules: no orchard, certification, facility or founder claims until the owner supplies them;
 * promises below mirror live configuration (free-delivery threshold) and the published freshness policy.
 */
interface StoryCopy {
  eyebrow: string;
  title: string;
  intro: string;
  wordLabel: string;
  nameHeading: string;
  nameText: string;
  journeyHeading: string;
  steps: Array<{ title: string; text: string }>;
  promisesHeading: string;
  promises: string[];
  policyLink: string;
  pantryEyebrow: string;
  pantryTitle: string;
  giftEyebrow: string;
  giftTitle: string;
  shop: string;
  gifts: string;
  journal: string;
  journalLink: string;
  seoDescription: string;
}

const formatRupees = (amount: number) => `Rs. ${amount.toLocaleString('en-PK')}`;

function copyFor(language: LanguageCode, threshold: string): StoryCopy {
  if (language === 'ur') {
    return {
      eyebrow: 'ہماری کہانی',
      title: 'برکت، دسترخوان تک',
      intro:
        'البرکہ کا نام برکت سے ہے: وہ نعمت جو اللہ تعالیٰ ایمانداری سے کمائی اور محبت سے بانٹی گئی چیز میں رکھتا ہے۔ ہم لاہور سے خشک میوہ جات اور تحائف چھانٹتے، پیک کرتے اور بھیجتے ہیں، اور کوشش کرتے ہیں کہ یہ برکت آپ تک پوری کی پوری پہنچے۔',
      wordLabel: 'لفظ برکت، خطاطی میں',
      nameHeading: 'یہ نام کیوں',
      nameText:
        'برکت کوئی ایسی چیز نہیں جو ہم ڈبے میں ڈال سکیں؛ یہ اللہ کی دین ہے۔ ہمارا حصہ یہ ہے کہ اپنا کام ایمانداری سے کریں: پورا وزن، صاف چھانٹی، احتیاط سے پیکنگ اور واضح قیمت۔ البرکہ کا مطلب یہی ہے کہ ہر آرڈر اپنی پوری برکت کے ساتھ آپ تک پہنچے۔',
      journeyHeading: 'فصل سے دسترخوان تک',
      steps: [
        { title: 'رزق', text: 'ہر فصل اللہ کا رزق ہے، جسے کسانوں کے ہاتھوں نے اُگایا اور سمیٹا۔ ہماری شروعات اسی کی قدر سے ہوتی ہے۔' },
        { title: 'چھانٹی', text: 'لاہور میں ہم ہاتھ سے چھانٹی کرتے ہیں: ثابت دانے، ایک جیسا سائز، اور وہی جو ہم اپنے گھر میں پیش کریں۔' },
        { title: 'ایمانداری', text: 'پورا وزن، صاف قیمت اور سیل شدہ پیکنگ۔ جو لیبل پر لکھا ہے، وہی آپ کو ملتا ہے۔' },
        { title: 'دسترخوان', text: 'آرڈر پر تیار، پورے پاکستان میں روانہ: آپ کے اپنے دسترخوان پر، یا کسی پیارے کے لیے تحفہ بن کر۔' },
      ],
      promisesHeading: 'ہمارے وعدے',
      promises: [
        `لاہور میں ${threshold} یا زیادہ کے آرڈر پر مفت ڈیلیوری۔`,
        'لاہور سے روانگی پیر تا ہفتہ۔',
        'کیش آن ڈیلیوری یا بینک ٹرانسفر۔',
        'ڈیلیوری کے 48 گھنٹے میں تازگی کا مسئلہ بتائیں تو تبدیلی یا رقم واپسی، پالیسی کے مطابق۔',
      ],
      policyLink: 'تازگی کی پالیسی پڑھیں',
      pantryEyebrow: 'روزمرہ کے لیے',
      pantryTitle: 'اپنی پسند کی چیزوں کے لیے جگہ بنائیں۔',
      giftEyebrow: 'کسی خاص کے لیے',
      giftTitle: 'بانٹنے کا ایک خوبصورت طریقہ۔',
      shop: 'شاپ',
      gifts: 'تحائف دیکھیں',
      journal: 'آپ کی پینٹری، دسترخوان اور اگلے تحفے کے لیے خیالات۔',
      journalLink: 'جرنل',
      seoDescription: 'البرکہ کا مطلب: برکت، فصل سے آپ کے دسترخوان تک۔ لاہور میں ہاتھ سے چھانٹی اور پیکنگ۔',
    };
  }
  if (language === 'ar') {
    return {
      eyebrow: 'قصتنا',
      title: 'البركة، إلى مائدتك',
      intro:
        'اسمنا «البركة»: النعمة التي يضعها الله فيما يُكسب بأمانة ويُقدَّم بمحبة. نفرز الفواكه المجففة والهدايا ونغلفها ونرسلها من لاهور، ونحرص أن تصلك هذه البركة كاملة.',
      wordLabel: 'كلمة «بركت» بالخط النستعليقي',
      nameHeading: 'لماذا هذا الاسم',
      nameText:
        'البركة ليست شيئًا نضعه في علبة؛ إنها من الله. أما دورنا فأن نؤدي عملنا بأمانة: وزنٌ وافٍ، وفرزٌ نظيف، وتغليفٌ بعناية، وسعرٌ واضح. وهذا معنى اسمنا: أن يصلك كل طلب ببركته كاملة.',
      journeyHeading: 'من الحصاد إلى المائدة',
      steps: [
        { title: 'الرزق', text: 'كل حصادٍ رزقٌ من الله، زرعته وجمعته أيدي المزارعين. ونبدأ بتقديره.' },
        { title: 'الفرز', text: 'في لاهور نفرز يدويًا: حبات كاملة وأحجام متقاربة، ولا شيء لا نقدّمه في بيوتنا.' },
        { title: 'الأمانة', text: 'وزنٌ وافٍ وسعرٌ واضح وتغليفٌ محكم. ما على الملصق هو ما يصلك.' },
        { title: 'المائدة', text: 'يُجهَّز عند الطلب ويُرسل إلى أنحاء باكستان، إلى مائدتك أو هديةً لمن تحب.' },
      ],
      promisesHeading: 'ما نلتزم به',
      promises: [
        `توصيل مجاني داخل لاهور للطلبات من ${threshold} فأكثر.`,
        'الشحن من لاهور من الاثنين إلى السبت.',
        'الدفع عند الاستلام أو التحويل البنكي.',
        'أبلغنا بأي مشكلة في النضارة خلال 48 ساعة من الاستلام: استبدال أو استرداد وفق السياسة.',
      ],
      policyLink: 'اقرأ سياسة النضارة',
      pantryEyebrow: 'لكل يوم',
      pantryTitle: 'اجعل مكانًا لما تحب.',
      giftEyebrow: 'لشخص مميز',
      giftTitle: 'طريقة جميلة للمشاركة.',
      shop: 'المتجر',
      gifts: 'استكشف الهدايا',
      journal: 'أفكار لمؤونتك ومائدتك وهديتك القادمة.',
      journalLink: 'المجلة',
      seoDescription: 'معنى البركة: من الحصاد إلى مائدتك. فرز وتغليف يدوي في لاهور.',
    };
  }
  return {
    eyebrow: 'Our story',
    title: 'Barakah, to your table.',
    intro:
      'AllBarka takes its name from al-barakah: the blessing Allah places in what is earned honestly and shared with care. We sort, pack and send dry fruits and gifts from Lahore, and we work to keep that blessing whole on its way to you.',
    wordLabel: 'Barakat, the Urdu word for blessing, in calligraphy',
    nameHeading: 'Why the name',
    nameText:
      'Barakah is not something we can put in a box; it is from Allah. Our part is to do our work honestly: full weight, clean sorting, careful packing and a price you can read. That is what AllBarka means to us: every order should reach you with all of the barakah it began with.',
    journeyHeading: 'From harvest to dastarkhwan',
    steps: [
      { title: 'Rizq', text: 'Every harvest is rizq from Allah, grown and gathered by farmers’ hands. We start by treating it with respect.' },
      { title: 'Chhanti', text: 'In Lahore we sort by hand: whole pieces, even sizes, and nothing we would not serve in our own homes.' },
      { title: 'Imaandari', text: 'Honest weight, clear prices and sealed packs. What the label says is what you receive.' },
      { title: 'Dastarkhwan', text: 'Packed to order and sent across Pakistan, to your own table or as a gift to someone you love.' },
    ],
    promisesHeading: 'What you can hold us to',
    promises: [
      `Free delivery in Lahore on orders of ${threshold} or more.`,
      'Lahore dispatch Monday to Saturday.',
      'Cash on delivery or bank transfer.',
      'Tell us about a freshness problem within 48 hours of delivery: replacement or refund, as our policy sets out.',
    ],
    policyLink: 'Read the freshness policy',
    pantryEyebrow: 'For the everyday',
    pantryTitle: 'Make room for your favourites.',
    giftEyebrow: 'For someone special',
    giftTitle: 'A thoughtful way to share.',
    shop: 'Shop',
    gifts: 'Explore gifts',
    journal: 'Ideas for your pantry, your table and your next gift.',
    journalLink: 'The Journal',
    seoDescription: 'What AllBarka means: barakah, from the harvest to your table. Hand-sorted and packed in Lahore.',
  };
}

export default function BarakahStoryPage() {
  const { language } = useLanguage();
  const threshold = formatRupees(STORE_CONFIG.shipping.freeThreshold);
  const copy = copyFor(language, threshold);
  const rtl = language !== 'en';
  const headingFont = language === 'ur' ? 'font-urdu' : language === 'ar' ? 'font-arabic' : '';

  return (
    <article className="heritage-story barakah-story" dir={rtl ? 'rtl' : 'ltr'} lang={language}>
      <SEO title={copy.eyebrow} description={copy.seoDescription} canonicalPath="/story" image="/images/og-image.jpg" />
      <header className="story-opening">
        <div>
          <p className="journal-eyebrow">{copy.eyebrow}</p>
          <h1 className={headingFont}>{copy.title}</h1>
          <p className="story-intro">{copy.intro}</p>
          <Link to="/shop">
            {copy.shop} <ArrowRight size={17} className="rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
        <figure className="barakah-story-arch">
          <svg viewBox={BARKAT_VIEWBOX} role="img" aria-label={copy.wordLabel} className="barakah-story-word">
            <defs>
              <linearGradient id="barakah-story-gilt" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F7DE9C" />
                <stop offset="45%" stopColor="#D4AF37" />
                <stop offset="100%" stopColor="#9C7420" />
              </linearGradient>
            </defs>
            {BARKAT_PATHS.map((d, index) => (
              <path key={index} d={d} fill="url(#barakah-story-gilt)" />
            ))}
          </svg>
        </figure>
      </header>

      <section className="story-name" aria-labelledby="story-name-heading">
        <h2 id="story-name-heading" className={headingFont}>{copy.nameHeading}</h2>
        <p dir="auto">{copy.nameText}</p>
      </section>

      <section className="story-journey" aria-labelledby="story-journey-heading">
        <h2 id="story-journey-heading" className={headingFont}>{copy.journeyHeading}</h2>
        <ol>
          {copy.steps.map((step, index) => (
            <li key={step.title}>
              <span aria-hidden="true" className="story-journey-step">{index + 1}</span>
              <h3 className={headingFont}>{step.title}</h3>
              <p dir="auto">{step.text}</p>
            </li>
          ))}
        </ol>
        <div className="story-journey-photos">
          {[BRANDED_IMAGERY.handGrading, BRANDED_IMAGERY.sealing].map(photo => (
            <figure key={photo.src}>
              <img src={photo.src} srcSet={photo.srcSet} sizes="(max-width: 767px) 100vw, 45vw" width={photo.width} height={photo.height}
                alt={brandedAlt(photo, language)} loading="lazy" decoding="async" />
            </figure>
          ))}
        </div>
      </section>

      <section className="story-promises" aria-labelledby="story-promises-heading">
        <h2 id="story-promises-heading" className={headingFont}>{copy.promisesHeading}</h2>
        <ul>
          {copy.promises.map((promise) => (
            <li key={promise} dir="auto">{promise}</li>
          ))}
        </ul>
        <Link to="/policies/refund">
          {copy.policyLink} <ArrowRight size={16} className="rtl:rotate-180" aria-hidden="true" />
        </Link>
      </section>

      <section className="story-paths">
        <div>
          <p className="journal-eyebrow">{copy.pantryEyebrow}</p>
          <h2 className={headingFont}>{copy.pantryTitle}</h2>
          <Link to="/shop">
            {copy.shop} <ArrowRight size={16} className="rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
        <div>
          <p className="journal-eyebrow">{copy.giftEyebrow}</p>
          <h2 className={headingFont}>{copy.giftTitle}</h2>
          <Link to="/gifting">
            {copy.gifts} <ArrowRight size={16} className="rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </section>
      <footer className="story-journal-link">
        <p>{copy.journal}</p>
        <Link to="/journal">
          {copy.journalLink} <ArrowRight size={18} className="rtl:rotate-180" aria-hidden="true" />
        </Link>
      </footer>
    </article>
  );
}
