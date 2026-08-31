import React from 'react';

export const ProductCardSkeleton: React.FC = () => {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/50 p-4 space-y-4 overflow-hidden">
      <div className="w-full aspect-square rounded-xl bg-slate-200 dark:bg-slate-800 animate-shimmer" />
      <div className="space-y-2">
        <div className="w-1/3 h-3 rounded bg-slate-200 dark:bg-slate-800 animate-shimmer" />
        <div className="w-3/4 h-5 rounded bg-slate-200 dark:bg-slate-800 animate-shimmer" />
        <div className="w-1/2 h-4 rounded bg-slate-200 dark:bg-slate-800 animate-shimmer" />
      </div>
      <div className="pt-2 flex items-center justify-between">
        <div className="w-1/3 h-6 rounded bg-slate-200 dark:bg-slate-800 animate-shimmer" />
        <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 animate-shimmer" />
      </div>
    </div>
  );
};

export const ProductGridSkeleton: React.FC<{ count?: number }> = ({ count = 8 }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
};
