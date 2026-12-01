import React, { useState, useEffect } from 'react';
import { ChevronUp } from 'lucide-react';
import { usePrefersReducedMotion as useReducedMotion } from '../hooks/usePrefersReducedMotion';
import { MOTION_EASE_CSS } from '../lib/motion';

export interface BackToTopProps {
  hide?: boolean;
  threshold?: number;
  hasCartBar?: boolean;
}

export const BackToTop: React.FC<BackToTopProps> = ({
  threshold = 600,
  hasCartBar = false,
  hide = false,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const checkScroll = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      setIsVisible(scrollY > threshold);
    };
    window.addEventListener('scroll', checkScroll, { passive: true });
    return () => window.removeEventListener('scroll', checkScroll);
  }, [threshold]);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
    });
  };

  if (!isVisible || hide) return null;

  return (
    <div
      // Desktop only (lg+): on phones and tablets the bottom tab bar owns that edge and the button covered text and controls.
      className={`fixed z-30 hidden pb-[env(safe-area-inset-bottom)] lg:block ${
        hasCartBar ? 'bottom-[148px] sm:bottom-[158px]' : 'bottom-[88px] sm:bottom-[98px]'
      }`}
      style={{
        insetInlineEnd: '1rem',
        animation: shouldReduceMotion ? undefined : `allbarka-sheet-enter 220ms ${MOTION_EASE_CSS} both`,
      }}
    >
      <button
        id="back-to-top-btn"
        type="button"
        onClick={scrollToTop}
        className="group w-[44px] h-[44px] sm:w-11 sm:h-11 rounded-full bg-[var(--color-surface,#FDFBF7)] dark:bg-[var(--color-surface-elevated,#222A28)] text-[var(--color-primary,#1E3A2B)] dark:text-[var(--color-gold,#D4A843)] flex items-center justify-center shadow-[var(--shadow-card)] border border-[var(--color-accent,#C7982F)]/60 hover:border-[var(--color-accent,#C7982F)] transition-transform duration-200 hover:scale-105 motion-safe:active:scale-[0.97] cursor-pointer"
        aria-label="Scroll to top"
      >
        <ChevronUp size={22} className="transition-transform duration-300 group-hover:-translate-y-0.5" />
      </button>
    </div>
  );
};

export default BackToTop;
