import React, { useState, type ReactNode } from 'react';
import { motion, useMotionValue, useTransform, useReducedMotion, type PanInfo, type Transition } from 'motion/react';
import { cn } from '../lib/utils';

// Adapted from a swipeable 3D card carousel: next-themes/hugeicons removed,
// AllBarka tokens applied, dots made 44px touch targets.

export interface CardSwipeItem {
  id: string;
  title: string;
  description: string;
  icon: ReactNode;
  action?: ReactNode;
}

interface CardSwipeProps {
  items: CardSwipeItem[];
  /** Accessible label for the carousel region. */
  label: string;
  /** Builds the label of each pagination dot, e.g. (i) => `Card ${i}`. */
  dotLabel: (index: number) => string;
  itemWidth?: number;
  itemHeight?: number;
  className?: string;
}

const GAP = 16;
const DRAG_BUFFER = 50;
const VELOCITY_THRESHOLD = 500;
const SPRING: Transition = { type: 'spring', stiffness: 330, damping: 30 };

interface CarouselCardProps {
  item: CardSwipeItem;
  index: number;
  x: ReturnType<typeof useMotionValue<number>>;
  step: number;
  width: number;
  height: number;
  active: boolean;
}

function CarouselCard({ item, index, x, step, width, height, active }: CarouselCardProps) {
  const range = [-(index + 1) * step, -index * step, -(index - 1) * step];
  const rotateY = useTransform(x, range, [90, 0, -90], { clamp: false });

  return (
    <motion.div
      role="group"
      aria-roledescription="slide"
      aria-hidden={!active}
      style={{ width, height, rotateY, flexShrink: 0 }}
      className="flex cursor-grab flex-col items-start rounded-[32px] border border-[#C7982F]/30 bg-[#FFFCF7] p-7 text-left active:cursor-grabbing sm:p-8 dark:border-[#C7982F]/25 dark:bg-[#0B2A22]"
    >
      <div className="mask-squircle mb-6 flex h-16 w-16 items-center justify-center bg-[#1E3A2B] text-[#E4C783] dark:bg-[#C7982F] dark:text-[#042821]">
        {item.icon}
      </div>
      <h3 dir="auto" className="mb-2 font-serif text-2xl text-[#29231D] dark:text-[#FDFBF7]">
        {item.title}
      </h3>
      <p dir="auto" className="mb-6 text-[15px] leading-relaxed text-[#5B5147] dark:text-[#D9D2C5]">
        {item.description}
      </p>
      {item.action && <div className="mt-auto">{item.action}</div>}
    </motion.div>
  );
}

export default function CardSwipe({
  items,
  label,
  dotLabel,
  itemWidth = 300,
  itemHeight = 340,
  className
}: CardSwipeProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const step = itemWidth + GAP;

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    const { offset, velocity } = info;
    if (offset.x < -DRAG_BUFFER || velocity.x < -VELOCITY_THRESHOLD) {
      setCurrentIndex(prev => Math.min(prev + 1, items.length - 1));
    } else if (offset.x > DRAG_BUFFER || velocity.x > VELOCITY_THRESHOLD) {
      setCurrentIndex(prev => Math.max(prev - 1, 0));
    }
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight') setCurrentIndex(prev => Math.min(prev + 1, items.length - 1));
    if (event.key === 'ArrowLeft') setCurrentIndex(prev => Math.max(prev - 1, 0));
  };

  return (
    <div
      dir="ltr"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className={cn('flex flex-col items-center justify-center rounded-[32px] outline-none focus-visible:ring-2 focus-visible:ring-[#C7982F]', className)}
    >
      <div className="relative overflow-hidden" style={{ width: itemWidth, height: itemHeight }}>
        <motion.div
          className="flex"
          drag="x"
          dragConstraints={{ left: -step * (items.length - 1), right: 0 }}
          style={{
            gap: GAP,
            perspective: 1000,
            perspectiveOrigin: currentIndex * itemWidth + itemWidth / 2,
            x
          }}
          onDragEnd={handleDragEnd}
          animate={{ x: -(currentIndex * step) }}
          transition={reduce ? { duration: 0 } : SPRING}
        >
          {items.map((item, index) => (
            <CarouselCard
              key={item.id}
              item={item}
              index={index}
              x={x}
              step={step}
              width={itemWidth}
              height={itemHeight}
              active={index === currentIndex}
            />
          ))}
        </motion.div>
      </div>

      <div className="mt-2 flex">
        {items.map((item, i) => (
          <button
            key={item.id}
            type="button"
            aria-label={dotLabel(i + 1)}
            aria-current={currentIndex === i}
            onClick={() => setCurrentIndex(i)}
            className="flex h-11 w-11 items-center justify-center"
          >
            <span
              className={cn(
                'h-2 rounded-full transition-all duration-200',
                currentIndex === i ? 'w-6 bg-[#C7982F]' : 'w-2 bg-[#C7982F]/35'
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
