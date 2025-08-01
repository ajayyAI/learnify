'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { Suspense, lazy } from 'react';

const LazyReviewsContent = lazy(() =>
  import('./reviews-content').then((module) => ({
    default: module.ReviewsContent,
  }))
);

interface CourseReviewsProps {
  slug: string;
}

const ReviewsSkeleton = () => (
  <div className="mb-8">
    <div className="mb-6">
      <Skeleton className="mb-2 h-8 w-64" />
      <Skeleton className="h-6 w-48" />
    </div>
    <div className="grid gap-6 md:grid-cols-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="space-y-3 rounded-lg border bg-card p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-16 w-full" />
          <div className="flex items-center gap-4">
            <Skeleton className="h-6 w-16" />
            <Skeleton className="h-6 w-6" />
            <Skeleton className="h-6 w-6" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const CourseReviews = ({ slug }: CourseReviewsProps) => {
  return (
    <Suspense fallback={<ReviewsSkeleton />}>
      <LazyReviewsContent slug={slug} />
    </Suspense>
  );
};
