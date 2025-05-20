'use client';

import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { memo } from 'react';

/**
 * Loading skeleton component for course description
 * Memoized to prevent unnecessary re-renders
 */
export const LoadingSkeleton = memo(function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header skeleton */}
      <div className="space-y-3">
        <Skeleton className="h-7 w-3/4 rounded-lg" />
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-5 w-40 rounded-lg" />
        </div>
      </div>
      <Skeleton className="h-px w-full" />
      {/* Description skeleton */}
      <div className="space-y-4">
        <Skeleton className="h-4 w-full rounded-lg" />
        <Skeleton className="h-4 w-full rounded-lg" />
        <Skeleton className="h-4 w-3/4 rounded-lg" />
      </div>
      {/* Details skeleton */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[0, 1].map((index) => (
          <div key={index} className="space-y-2">
            <Skeleton className="h-5 w-32 rounded-lg" />
            <Skeleton className="h-4 w-full rounded-lg" />
            <Skeleton className="h-4 w-3/4 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
});
