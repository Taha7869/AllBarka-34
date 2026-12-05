import React from 'react';
import { useDragScroll } from '../hooks/useDragScroll';
import { useLanguage } from '../contexts/LanguageContext';
import { CANONICAL_CATEGORIES, resolveCategorySlug } from '../config/categories';

export interface CategoryPillItem {
  id: string;
  label: string;
  emoji: string;
  categoryFilter?: string;
  searchTerm?: string;
}

const FEATURED_CATEGORY_PILLS: CategoryPillItem[] = [
  {
    id: 'all',
    label: 'All Items',
    emoji: '',
    categoryFilter: 'all',
    searchTerm: '',
  },
  {
    id: 'pistachios',
    label: 'Premium Pistachios',
    emoji: '',
    categoryFilter: 'nuts',
    searchTerm: 'pistachio',
  },
  {
    id: 'walnuts',
    label: 'Handpicked Walnuts',
    emoji: '',
    categoryFilter: 'nuts',
    searchTerm: 'walnut',
  },
  {
    id: 'oils',
    label: 'Oils',
    emoji: '',
    categoryFilter: 'oils',
    searchTerm: '',
  },
  {
    id: 'gift-boxes',
    label: 'Gift Boxes & Deals',
    emoji: '',
    categoryFilter: 'gift-boxes',
    searchTerm: '',
  },
  {
    id: 'seeds',
    label: 'Seeds & Pantry',
    emoji: '',
    categoryFilter: 'seeds',
    searchTerm: '',
  },
];

export const CATEGORY_PILLS: CategoryPillItem[] = [
  ...FEATURED_CATEGORY_PILLS,
  ...Object.values(CANONICAL_CATEGORIES)
    .filter(category => !FEATURED_CATEGORY_PILLS.some(pill => resolveCategorySlug(pill.categoryFilter) === category.id))
    .map(category => ({
      id: category.id,
      label: category.shortName,
      emoji: '',
      categoryFilter: category.id,
      searchTerm: '',
    })),
];

interface CategoryQuickPillsProps {
  selectedId?: string;
  onSelectCategory?: (item: CategoryPillItem) => void;
  className?: string;
  variant?: 'default' | 'editorial';
}

export default function CategoryQuickPills({
  selectedId = 'all',
  onSelectCategory,
  className = '',
  variant = 'default',
}: CategoryQuickPillsProps) {
  const { t } = useLanguage();
  const editorial = variant === 'editorial';
  const scrollContainerRef = useDragScroll<HTMLDivElement>();

  const handlePillClick = (item: CategoryPillItem) => {
    onSelectCategory?.(item);
  };

  return (
    <div className={`${editorial ? 'table-category-pills' : 'w-full max-w-4xl mx-auto px-4 sm:px-6 relative select-none'} ${className}`}>
      <div className={editorial ? 'table-category-frame' : 'relative'}>
        <div
          ref={scrollContainerRef}
          className={editorial ? 'table-category-track' : 'shop-quick-pills-track'}
        >
          {CATEGORY_PILLS.map(item => {
            const isSelected = selectedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePillClick(item)}
                aria-pressed={isSelected}
                className={editorial ? 'table-category-pill focus-ring min-h-[44px] min-w-[44px]' : 'shop-quick-pill focus-ring'}
              >
                <span dir="auto">
                  {t(
                    `boutique.pill.${item.id}`,
                    CANONICAL_CATEGORIES[item.id] ? t(`shop.${item.id}`, item.label) : item.label,
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
