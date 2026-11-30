import React from 'react';

export const PropertyCardSkeleton: React.FC = () => (
  <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
    <div className="aspect-[16/10] w-full skeleton-shimmer" />
    <div className="p-5 space-y-3">
      <div className="h-3 w-28 rounded skeleton-shimmer" />
      <div className="h-5 w-4/5 rounded skeleton-shimmer" />
      <div className="h-3.5 w-3/5 rounded skeleton-shimmer" />
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
        <div className="h-6 w-28 rounded skeleton-shimmer" />
        <div className="h-4 w-20 rounded skeleton-shimmer" />
      </div>
      <div className="pt-2 flex items-center justify-between">
        <div className="h-3 w-36 rounded skeleton-shimmer" />
        <div className="h-4 w-20 rounded skeleton-shimmer" />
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
