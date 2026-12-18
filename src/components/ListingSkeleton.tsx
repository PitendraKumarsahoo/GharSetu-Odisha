import React from 'react';

export const PropertyCardSkeleton: React.FC = () => (
  <div className="surface-architectural overflow-hidden rounded-[16px] bg-white">
    <div className="aspect-[16/10] w-full skeleton-shimmer" />
    <div className="p-4.5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="h-5 w-28 rounded-md skeleton-shimmer" />
        <div className="h-4 w-20 rounded-md skeleton-shimmer" />
      </div>
      <div className="h-4 w-4/5 rounded-md skeleton-shimmer" />
      <div className="h-3.5 w-3/5 rounded-md skeleton-shimmer" />
      <div className="pt-3 border-t border-[#E8EAF0] flex items-center justify-between">
        <div className="h-3 w-36 rounded-md skeleton-shimmer" />
        <div className="h-4 w-20 rounded-md skeleton-shimmer" />
      </div>
    </div>
  </div>
);

export const ListingGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: count }).map((_, idx) => (
      <PropertyCardSkeleton key={idx} />
    ))}
  </div>
);
