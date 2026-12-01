import { usePrefersReducedMotion as useReducedMotion } from '../hooks/usePrefersReducedMotion';
import { Heart } from 'lucide-react';
import { motion } from 'motion/react';

interface PulseHeartProps {
  liked: boolean;
  onChange: (liked: boolean) => void;
  label: string;
  savedLabel: string;
  className?: string;
  /** 'icon' is a round 44px heart for sitting on a photo; the label becomes the accessible name only. */
  variant?: 'pill' | 'icon';
}

/** A quiet, controlled heart for a locally saved product. */
export default function PulseHeart({ liked, onChange, label, savedLabel, className = '', variant = 'pill' }: PulseHeartProps) {
  const reduceMotion = useReducedMotion();
  const heart = (
    <motion.span key={liked ? 'saved' : 'idle'} initial={reduceMotion ? false : { scale: 0.65 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 16 }}>
      <Heart size={variant === 'icon' ? 18 : 16} fill={liked ? 'currentColor' : 'none'} strokeWidth={1.8} />
    </motion.span>
  );

  if (variant === 'icon') {
    return (
      <button
        type="button"
        aria-pressed={liked}
        aria-label={liked ? savedLabel : label}
        title={liked ? savedLabel : label}
        onClick={() => onChange(!liked)}
        className={`pdp-photo-action inline-flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-sm transition-colors focus-ring cursor-pointer ${liked ? 'border-[#C7982F]/80 bg-[#FFFCF7]/95 text-[#9A6F12] dark:bg-[#131A18]/90 dark:text-[#E4C783]' : 'border-[#C7982F]/45 bg-[#FFFCF7]/92 text-[#1E3A2B] hover:text-[#9A6F12] dark:bg-[#131A18]/80 dark:text-[#F6F1EA] dark:hover:text-[#E4C783]'} ${className}`}
      >
        {heart}
      </button>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={liked}
      aria-label={liked ? savedLabel : label}
      onClick={() => onChange(!liked)}
      className={`group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 text-[10px] font-bold shadow-sm transition-colors focus-ring sm:text-xs ${liked ?'border-[#C7982F]/65 bg-[#C7982F]/10 text-[#806326] dark:text-[#E4C783]':'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[#C7982F]/65 hover:text-[#806326] dark:hover:text-[#E4C783]'} ${className}`}
    >
      {heart}
      <span>{liked ? savedLabel : label}</span>
    </button>
  );
}
