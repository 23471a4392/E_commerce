import React from 'react';

export function Skeleton({ className = '' }: { className?: string }): React.ReactElement {
  return <div className={`animate-pulse rounded-md bg-gray-200 ${className}`} aria-hidden="true" />;
}

export function ProductCardSkeleton(): React.ReactElement {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3" aria-hidden="true">
      <Skeleton className="aspect-square w-full rounded-lg" />
      <Skeleton className="h-3 w-1/3" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-9 w-full rounded-lg" />
    </div>
  );
}
