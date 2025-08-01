'use client';

import { Button } from '@/components/ui/button';
import { useCourseBySlug } from '@/hooks/course';
import { useCourseReviews } from '@/hooks/review';
import { useMemo, useState } from 'react';
import { ReviewGrid } from './review-grid';
import { ReviewSummary } from './review-summary';

interface ReviewsContentProps {
  slug: string;
}

export const ReviewsContent = ({ slug }: ReviewsContentProps) => {
  const [showAll, setShowAll] = useState(false);
  const initialLimit = 4;

  // Get course data for review summary
  const { data: course } = useCourseBySlug({
    slug,
    options: { includeRelations: true },
  });

  // Get reviews with appropriate limit
  const {
    data: reviewsData,
    isLoading,
    error,
  } = useCourseReviews(course?.id || '', {
    skip: 0,
    take: showAll ? 20 : initialLimit,
  });

  // Memoize computed values
  const reviewsInfo = useMemo(() => {
    if (!course || !reviewsData) return null;

    return {
      reviews: reviewsData.items || [],
      totalReviews: reviewsData.pagination?.totalItems || 0,
      hasMoreReviews: (reviewsData.pagination?.totalItems || 0) > initialLimit,
    };
  }, [course, reviewsData]);

  // Don't render if no course data yet
  if (!course) return null;

  // Show loading state while fetching reviews
  if (isLoading && !reviewsInfo) {
    return (
      <div className="mb-8">
        <div className="mb-6">
          <div className="mb-2 h-8 w-64 animate-pulse rounded bg-muted" />
          <div className="h-6 w-48 animate-pulse rounded bg-muted" />
        </div>
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-3 rounded-lg border bg-card p-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 animate-pulse rounded-full bg-muted" />
                <div className="space-y-2">
                  <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-20 animate-pulse rounded bg-muted" />
                </div>
              </div>
              <div className="h-4 w-32 animate-pulse rounded bg-muted" />
              <div className="h-16 w-full animate-pulse rounded bg-muted" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!reviewsInfo) return null;

  const { reviews, totalReviews, hasMoreReviews } = reviewsInfo;

  // Don't render if no reviews
  if (totalReviews === 0) return null;

  return (
    <div className="mb-8">
      <ReviewSummary
        averageRating={course.averageRating || 0}
        totalReviews={totalReviews}
      />

      <ReviewGrid reviews={reviews} isLoading={isLoading} error={error} />

      {hasMoreReviews && !showAll && !isLoading && (
        <div className="mt-6 text-center">
          <Button
            variant="outline"
            onClick={() => setShowAll(true)}
            className="border-purple-200 text-purple-600 hover:bg-purple-50 hover:text-purple-700"
          >
            Show all reviews
          </Button>
        </div>
      )}
    </div>
  );
};
