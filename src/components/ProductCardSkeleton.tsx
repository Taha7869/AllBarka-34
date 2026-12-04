import React from 'react';

interface ProductCardSkeletonProps {
  key?: React.Key;
  viewMode?: 'grid' | 'list';
}

export function ProductCardSkeleton({ viewMode = 'grid' }: ProductCardSkeletonProps) {
  if (viewMode === 'list') {
    return (
      <div className="shop-skeleton-card shop-card-list select-none animate-pulse motion-reduce:animate-none" aria-hidden="true">
        <div className="shop-skeleton-media h-24 w-24 sm:h-[120px] sm:w-[120px] shrink-0" />
        <div className="shop-skeleton-body flex-1 justify-between py-1">
          <div className="shop-skeleton-line h-4 w-3/4 sm:h-5" />
          <div className="flex items-center justify-between gap-2 pt-2">
            <div className="shop-skeleton-line h-4 w-24" />
            <div className="shop-skeleton-circle" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="shop-skeleton-card select-none animate-pulse motion-reduce:animate-none" aria-hidden="true">
      <div className="shop-skeleton-media" />
      <div className="shop-skeleton-body">
        <div className="shop-skeleton-line h-[1.25rem] w-4/5 sm:h-[2.75rem]" />
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <div className="shop-skeleton-line h-4 w-24" />
          <div className="shop-skeleton-circle" />
        </div>
      </div>
    </div>
  );
}

interface ProductGridSkeletonProps {
  count?: number;
  viewMode?: 'grid' | 'list';
}

export default function ProductGridSkeleton({ count = 8, viewMode = 'grid' }: ProductGridSkeletonProps) {
  const items = Array.from({ length: count }, (_, i) => i);

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading products"
      className={
        viewMode === 'list'
          ? 'grid grid-cols-1 gap-3.5 md:grid-cols-2'
          : 'grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4'
      }
    >
      {items.map(key => (
        <ProductCardSkeleton key={key} viewMode={viewMode} />
      ))}
    </div>
  );
}
