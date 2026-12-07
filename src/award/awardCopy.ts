import type { LanguageCode } from '../contexts/LanguageContext';

/** Copy for the award (Dastarkhwan + Atelier) storefront. Every claim mirrors existing, supported site copy. */
export type ChapterId = 'mehmaan' | 'iftar' | 'shaadi' | 'tohfa';

interface AwardCopy {
  nav: { shop: string; atelier: string; occasions: string; story: string; bag: string; menu: string; close: string; preview: string; liveSite: string; home: string; language: string };
  hero: { eyebrow: string; title: [string, string]; sub: string; cta: string; secondary: string; cue: string; sealLabel: string };
  chapters: Record<ChapterId, { kicker: string; title: string; text: string }>;
  chapterNav: string;
  atelier: { eyebrow: string; title: string; steps: [string, string, string, string]; cta: string };
  standards: { eyebrow: string; lines: [string, string, string]; details: [string, string, string] };
  concierge: { eyebrow: string };
  sheet: { weight: string; quantity: string; add: string; added: string; details: string; options: string; quote: string; from: string; close: string; delivery: string; less: string; more: string; unavailable: string };
  footer: { shop: string; help: string; house: string; all: string; nuts: string; gifts: string; faq: string; shipping: string; track: string; contact: string; story: string; journal: string; occasions: string; whatsapp: string; rights: string; tagline: string };
  shop: { eyebrow: string; title: string; sub: string; search: string; all: string; results: string; empty: string; filters: string; details: string };
  product: { back: string; about: string; storage: string; allergens: string; packaging: string; contents: string; pairs: string; ask: string; liveOptions: string };
}

export const AWARD_COPY: Record<LanguageCode, AwardCopy> = {
  en: {
    nav: { shop: 'Shop', atelier: 'Gift box', occasions: 'Occasions', story: 'Story', bag: 'Bag', menu: 'Menu', close: 'Close', preview: 'Preview', liveSite: 'Live site', home: 'Home', language: 'Language' },
    hero: {
      eyebrow: 'Lahore · Dry fruits & gifting',
      title: ['Every table', 'deserves barkat.'],
      sub: 'Dates, dry fruits and gift boxes, graded and packed fresh in Lahore.',
      cta: 'Shop the table',
      secondary: 'Build a gift box',
      cue: 'Scroll to set the table',
      sealLabel: 'Barkat',
    },
    chapters: {
      mehmaan: { kicker: 'Mehmaan', title: 'When guests arrive', text: 'Nuts and dried fruit for the table, with clear weights and prices.' },
      iftar: { kicker: 'Iftar', title: 'For the iftar table', text: 'Dates, figs and honey for Ramadan evenings and every day.' },
      shaadi: { kicker: 'Shaadi', title: 'For the wedding', text: 'Bid boxes in tin, card and acrylic, empty or filled, for nikkah and mehndi.' },
      tohfa: { kicker: 'Tohfa', title: 'When it is a gift', text: 'Ready hampers in four compartments, ribboned and sealed.' },
    },
    chapterNav: 'Chapters',
    atelier: {
      eyebrow: 'Gift atelier',
      title: 'Build a box that says it for you.',
      steps: ['Choose the occasion', 'Fill each compartment', 'Add a card in Urdu or English', 'We seal it and deliver across Pakistan'],
      cta: 'Start your box',
    },
    standards: {
      eyebrow: 'The Lahore house standard',
      lines: ['Graded by size and lot.', 'Sealed fresh in Lahore.', 'Delivered across Pakistan.'],
      details: [
        'Whole kernels and plump dates, sorted before packing, with weight and price on every listing.',
        'Packed to order in barrier pouches and rigid boxes, with ribbons and printed cards for gifts.',
        'Scheduled dispatch in Lahore and nationwide delivery, with shipping shown at checkout.',
      ],
    },
    concierge: { eyebrow: 'Ask Barkat' },
    sheet: { weight: 'Weight', quantity: 'Quantity', add: 'Add to bag', added: 'Added to bag', details: 'Full details', options: 'See options', quote: 'Ask for a price', from: 'from', close: 'Close', delivery: 'Delivery across Pakistan, shipping shown at checkout.', less: 'One less', more: 'One more', unavailable: 'Currently unavailable' },
    footer: { shop: 'Shop', help: 'Help', house: 'House', all: 'All products', nuts: 'Dry fruits', gifts: 'Gift boxes', faq: 'FAQ', shipping: 'Shipping', track: 'Track an order', contact: 'Contact', story: 'Our story', journal: 'Journal', occasions: 'Occasions', whatsapp: 'Chat on WhatsApp', rights: 'All rights reserved.', tagline: 'Barakah, to your table.' },
    shop: { eyebrow: 'The pantry', title: 'Everything on the table', sub: 'Every product with its weight and current price. Tap a plate to add it.', search: 'Search dates, nuts, honey', all: 'All', results: 'products', empty: 'Nothing matches yet. Try another word or ask Barkat.', filters: 'All filters', details: 'Details' },
    product: { back: 'Back to the pantry', about: 'About this', storage: 'Storage', allergens: 'Allergens', packaging: 'Packaging', contents: 'In the box', pairs: 'Pairs well with', ask: 'Ask Barkat about this', liveOptions: 'Choose options' },
  },
  ur: {
    nav: { shop: 'شاپ', atelier: 'گفٹ باکس', occasions: 'مواقع', story: 'ہماری کہانی', bag: 'بیگ', menu: 'مینو', close: 'بند کریں', preview: 'پریویو', liveSite: 'موجودہ سائٹ', home: 'ہوم', language: 'زبان' },
    hero: {
      eyebrow: 'لاہور · خشک میوہ جات اور تحائف',
      title: ['ہر دسترخوان', 'برکت کا حقدار ہے۔'],
      sub: 'کھجوریں، خشک میوے اور گفٹ باکس، لاہور میں چُن کر تازہ پیک کیے گئے۔',
      cta: 'دسترخوان سے خریدیں',
      secondary: 'گفٹ باکس بنائیں',
      cue: 'نیچے سکرول کریں، دسترخوان سجے گا',
      sealLabel: 'برکت',
    },
    chapters: {
      mehmaan: { kicker: 'مہمان', title: 'جب مہمان آئیں', text: 'خشک میوے اور میوہ جات، واضح وزن اور قیمت کے ساتھ۔' },
      iftar: { kicker: 'افطار', title: 'افطار کے دسترخوان کے لیے', text: 'کھجور، انجیر اور شہد، رمضان کی شاموں اور ہر دن کے لیے۔' },
      shaadi: { kicker: 'شادی', title: 'شادی کے لیے', text: 'ٹن، کارڈ اور ایکریلک بِد باکس، خالی یا بھرے ہوئے، نکاح اور مہندی کے لیے۔' },
      tohfa: { kicker: 'تحفہ', title: 'جب تحفہ دینا ہو', text: 'چار خانوں والے تیار ہیمپر، ربن اور سیل کے ساتھ۔' },
    },
    chapterNav: 'ابواب',
    atelier: {
      eyebrow: 'گفٹ ایٹیلیئر',
      title: 'ایسا باکس بنائیں جو آپ کی بات کہے۔',
      steps: ['موقع چنیں', 'ہر خانہ بھریں', 'اردو یا انگریزی میں کارڈ لکھیں', 'ہم سیل کر کے پورے پاکستان میں پہنچاتے ہیں'],
      cta: 'اپنا باکس شروع کریں',
    },
    standards: {
      eyebrow: 'لاہور ہاؤس معیار',
      lines: ['سائز اور لاٹ کے حساب سے چُنا۔', 'لاہور میں تازہ سیل کیا۔', 'پورے پاکستان میں ترسیل۔'],
      details: [
        'ثابت گریاں اور بھری ہوئی کھجوریں، پیکنگ سے پہلے چُنی گئیں، ہر چیز پر وزن اور قیمت درج۔',
        'آرڈر پر بیریئر پاؤچ اور مضبوط باکس میں پیک، تحفے کے لیے ربن اور پرنٹڈ کارڈ کے ساتھ۔',
        'لاہور میں طے شدہ ترسیل اور ملک بھر میں ڈیلیوری، شپنگ چیک آؤٹ پر نظر آتی ہے۔',
      ],
    },
    concierge: { eyebrow: 'برکت سے پوچھیں' },
    sheet: { weight: 'وزن', quantity: 'تعداد', add: 'بیگ میں ڈالیں', added: 'بیگ میں شامل ہو گیا', details: 'مکمل تفصیل', options: 'آپشنز دیکھیں', quote: 'قیمت پوچھیں', from: 'سے شروع', close: 'بند کریں', delivery: 'پورے پاکستان میں ڈیلیوری، شپنگ چیک آؤٹ پر نظر آئے گی۔', less: 'ایک کم', more: 'ایک زیادہ', unavailable: 'فی الحال دستیاب نہیں' },
    footer: { shop: 'شاپ', help: 'مدد', house: 'ہاؤس', all: 'تمام مصنوعات', nuts: 'خشک میوہ جات', gifts: 'گفٹ باکس', faq: 'عام سوالات', shipping: 'ترسیل', track: 'آرڈر ٹریک کریں', contact: 'رابطہ', story: 'ہماری کہانی', journal: 'جرنل', occasions: 'مواقع', whatsapp: 'واٹس ایپ پر بات کریں', rights: 'جملہ حقوق محفوظ ہیں۔', tagline: 'برکت، آپ کے دسترخوان تک۔' },
    shop: { eyebrow: 'پینٹری', title: 'دسترخوان کی ہر چیز', sub: 'ہر چیز اپنے وزن اور موجودہ قیمت کے ساتھ۔ بیگ میں ڈالنے کے لیے پلیٹ پر ٹیپ کریں۔', search: 'کھجور، میوے، شہد تلاش کریں', all: 'سب', results: 'مصنوعات', empty: 'ابھی کچھ نہیں ملا۔ کوئی اور لفظ آزمائیں یا برکت سے پوچھیں۔', filters: 'تمام فلٹرز', details: 'تفصیل' },
    product: { back: 'پینٹری پر واپس', about: 'تفصیل', storage: 'محفوظ رکھنے کا طریقہ', allergens: 'الرجی', packaging: 'پیکنگ', contents: 'باکس میں کیا ہے', pairs: 'ساتھ میں اچھا لگے', ask: 'اس کے بارے میں برکت سے پوچھیں', liveOptions: 'آپشنز چنیں' },
  },
  ar: {
    nav: { shop: 'المتجر', atelier: 'صندوق الهدية', occasions: 'المناسبات', story: 'قصتنا', bag: 'الحقيبة', menu: 'القائمة', close: 'إغلاق', preview: 'معاينة', liveSite: 'الموقع الحالي', home: 'الرئيسية', language: 'اللغة' },
    hero: {
      eyebrow: 'لاهور · مكسرات وهدايا',
      title: ['كل مائدة', 'تستحق البركة.'],
      sub: 'تمور ومكسرات وصناديق هدايا، تُفرز وتُعبّأ طازجة في لاهور.',
      cta: 'تسوّق من المائدة',
      secondary: 'اصنع صندوق هدية',
      cue: 'مرّر لتُعَدّ المائدة',
      sealLabel: 'بركة',
    },
    chapters: {
      mehmaan: { kicker: 'الضيوف', title: 'حين يصل الضيوف', text: 'مكسرات وفواكه مجففة للمائدة، بأوزان وأسعار واضحة.' },
      iftar: { kicker: 'الإفطار', title: 'لمائدة الإفطار', text: 'تمور وتين وعسل لأمسيات رمضان ولكل يوم.' },
      shaadi: { kicker: 'الأعراس', title: 'للأعراس', text: 'علب بِد من المعدن والورق والأكريليك، فارغة أو معبأة، للنكاح والحناء.' },
      tohfa: { kicker: 'الهدايا', title: 'حين تكون هدية', text: 'سلال جاهزة بأربع خانات، مربوطة بشريط ومختومة.' },
    },
    chapterNav: 'الفصول',
    atelier: {
      eyebrow: 'مشغل الهدايا',
      title: 'اصنع صندوقًا يقول ما تريد.',
      steps: ['اختر المناسبة', 'املأ كل خانة', 'أضف بطاقة بالأردية أو الإنجليزية', 'نختمه ونوصله في أنحاء باكستان'],
      cta: 'ابدأ صندوقك',
    },
    standards: {
      eyebrow: 'معيار دار لاهور',
      lines: ['مفروزة حسب الحجم والدفعة.', 'مختومة طازجة في لاهور.', 'توصيل في أنحاء باكستان.'],
      details: [
        'حبات كاملة وتمور ممتلئة تُفرز قبل التعبئة، مع الوزن والسعر في كل منتج.',
        'تُعبّأ عند الطلب في أكياس عازلة وصناديق متينة، مع شرائط وبطاقات مطبوعة للهدايا.',
        'إرسال مجدول في لاهور وتوصيل لكل البلاد، ويظهر الشحن عند الدفع.',
      ],
    },
    concierge: { eyebrow: 'اسأل بركة' },
    sheet: { weight: 'الوزن', quantity: 'الكمية', add: 'أضف إلى الحقيبة', added: 'أُضيف إلى الحقيبة', details: 'التفاصيل الكاملة', options: 'عرض الخيارات', quote: 'اطلب السعر', from: 'ابتداءً من', close: 'إغلاق', delivery: 'توصيل في أنحاء باكستان، ويظهر الشحن عند الدفع.', less: 'أقل بواحد', more: 'أكثر بواحد', unavailable: 'غير متوفر حاليًا' },
    footer: { shop: 'المتجر', help: 'المساعدة', house: 'الدار', all: 'كل المنتجات', nuts: 'المكسرات', gifts: 'صناديق الهدايا', faq: 'الأسئلة الشائعة', shipping: 'الشحن', track: 'تتبع طلبًا', contact: 'تواصل معنا', story: 'قصتنا', journal: 'المدونة', occasions: 'المناسبات', whatsapp: 'تحدث عبر واتساب', rights: 'جميع الحقوق محفوظة.', tagline: 'البركة، إلى مائدتك.' },
    shop: { eyebrow: 'المخزن', title: 'كل ما على المائدة', sub: 'كل منتج بوزنه وسعره الحالي. اضغط على الطبق لإضافته.', search: 'ابحث عن تمر أو مكسرات أو عسل', all: 'الكل', results: 'منتجات', empty: 'لا نتائج بعد. جرّب كلمة أخرى أو اسأل بركة.', filters: 'كل الفلاتر', details: 'التفاصيل' },
    product: { back: 'العودة إلى المخزن', about: 'عن المنتج', storage: 'الحفظ', allergens: 'مسببات الحساسية', packaging: 'التعبئة', contents: 'في الصندوق', pairs: 'يُقدَّم جيدًا مع', ask: 'اسأل بركة عن هذا المنتج', liveOptions: 'اختر الخيارات' },
  },
};

export function awardCopy(language: LanguageCode): AwardCopy {
  return AWARD_COPY[language] || AWARD_COPY.en;
}
