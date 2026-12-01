import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { Banknote, CalendarClock, RefreshCcw, Truck } from 'lucide-react';
import { STORE_CONFIG } from '../config/store';
import ScrollReveal from './motion/ScrollReveal';

export default function TrustBadges() {
  const { t, isRtl } = useLanguage();

  // Specific, checkable promises instead of generic template badges.
  const threshold = `Rs. ${STORE_CONFIG.shipping.freeThreshold.toLocaleString('en-PK')}`;
  const badges = [
    {
      icon: Truck,
      title: t('trust.lahoreDelivery', 'Free delivery in Lahore'),
      desc: t('trust.lahoreDeliveryDesc', 'On orders of {amount} or more').replace('{amount}', threshold)
    },
    {
      icon: Banknote,
      title: t('trust.cod', 'Cash on delivery'),
      desc: t('trust.codDesc', 'Or pay by bank transfer')
    },
    {
      icon: RefreshCcw,
      title: t('trust.freshness48', '48-hour freshness promise'),
      desc: t('trust.freshness48Desc', 'Replacement or refund, per our policy')
    },
    {
      icon: CalendarClock,
      title: t('trust.dispatchDays', 'Lahore dispatch Mon–Sat'),
      desc: t('trust.dispatchDaysDesc', 'Same day before the daily cutoff')
    }
  ];

  return (
    <div className="w-full bg-[var(--color-surface)] py-3 sm:py-10 md:py-14 border-t border-[var(--color-border)] overflow-hidden">
      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-6 lg:gap-8">
          {badges.map((badge, idx) => (
            <ScrollReveal key={idx} index={idx} className="flex flex-row sm:flex-col items-center gap-2 sm:gap-0 text-start sm:text-center rounded-xl border border-[var(--color-border)]/70 sm:border-0 bg-[var(--color-base)]/40 sm:bg-transparent p-2.5 sm:p-0">
              <div className="w-8 h-8 sm:w-14 sm:h-14 shrink-0 rounded-full bg-[var(--color-base)] border border-[var(--color-accent)]/30 text-[var(--color-accent)] flex items-center justify-center sm:mb-4 shadow-[var(--shadow-card)]">
                <badge.icon size={15} className="sm:hidden" aria-hidden="true" />
                <badge.icon size={24} className="hidden sm:block" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif font-bold text-xs sm:text-sm text-[var(--color-ink)] sm:mb-1.5 leading-tight">
                  {badge.title}
                </h3>
                <p className="hidden sm:block text-xs text-[var(--color-ink)]/70 max-w-[200px] leading-relaxed">
                  {badge.desc}
                </p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </div>
  );
}
