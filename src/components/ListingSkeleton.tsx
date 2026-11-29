import React from 'react';

export const PropertyCardSkeleton: React.FC = () => (
  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white animate-pulse">
    <div className="aspect-[16/10] w-full bg-slate-200" />
    <div className="p-5 space-y-3">
      <div className="h-3 w-24 rounded bg-slate-200" />
      <div className="h-5 w-3/4 rounded bg-slate-200" />
      <div className="h-3.5 w-1/2 rounded bg-slate-200" />
      <div className="pt-3 border-t border-slate-100 flex justify-between">
        <div className="h-5 w-28 rounded bg-slate-200" />
        <div className="h-4 w-20 rounded bg-slate-200" />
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
