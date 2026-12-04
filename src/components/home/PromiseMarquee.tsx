import { useLanguage } from '../../contexts/LanguageContext';
import { STORE_CONFIG } from '../../config/store';

/** True, owner-approved house promises only (4 Dec 2026); no dispatch-time claims. */
const PROMISES = {
  en: (threshold: string) => ['Hand-graded in Lahore', `Free Lahore delivery from Rs. ${threshold}`, 'Packed fresh to order'],
  ur: (threshold: string) => ['لاہور میں ہاتھ سے چھانٹی', `لاہور میں ${threshold} روپے سے مفت ڈیلیوری`, 'آرڈر پر تازہ پیکنگ'],
  ar: (threshold: string) => ['تُفرز يدوياً في لاهور', `توصيل مجاني في لاهور من ${threshold} روبية`, 'تُعبأ طازجة عند الطلب'],
} as const;

export default function PromiseMarquee() {
  const { language, isRtl } = useLanguage();
  const threshold = STORE_CONFIG.shipping.freeThreshold.toLocaleString('en-PK');
  const items = (PROMISES[language as keyof typeof PROMISES] || PROMISES.en)(threshold);
  const textClass = language === 'ur' ? 'font-urdu text-[13px] leading-[2.2]' : language === 'ar' ? 'font-arabic text-[14px]' : 'text-[11px] font-semibold uppercase tracking-[0.2em]';
  const run = (hidden: boolean) => (
    <span className="promise-marquee-item" aria-hidden={hidden || undefined}>
      {[...items, ...items].map((item, index) => (
        <span key={`${item}-${index}`} className="inline-flex items-center gap-7">
          <span>{item}</span>
          <span aria-hidden="true" className="h-[5px] w-[5px] rotate-45 bg-[#C7982F]/80" />
        </span>
      ))}
    </span>
  );
  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className={`promise-marquee w-full py-3.5 text-[var(--color-accent-text,#806326)] ${textClass}`} role="note" aria-label={items.join(' · ')}>
      <div className="promise-marquee-track">
        {run(false)}
        {run(true)}
      </div>
    </div>
  );
}
