'use client';

import { Button } from '@/components/ui/button';
import { useCourseReviews } from '@/hooks/review';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { ReviewDisplay } from './review-display';
import type { ReviewListProps } from './types';

export function ReviewList({
  courseId,
  showPagination = true,
  itemsPerPage = 10,
  className,
  emptyMessage = 'No reviews yet. Be the first to review this course!',
}: ReviewListProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const skip = (currentPage - 1) * itemsPerPage;
  const take = itemsPerPage;

  const {
    data: reviewsData,
    isLoading,
    error,
    isFetching,
  } = useCourseReviews(courseId, { skip, take });

  const reviews = reviewsData?.items || [];
  const pagination = reviewsData?.pagination;

  if (isLoading && currentPage === 1) {
    return (
      <div className={cn('flex items-center justify-center py-8', className)}>
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="ml-2 text-muted-foreground text-sm">
          Loading reviews...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={cn('py-8 text-center', className)}>
        <p className="text-destructive text-sm">Failed to load reviews</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => window.location.reload()}
          className="mt-2"
        >
          Try Again
        </Button>
      </div>
    );
  }

  if (!reviews.length) {
    return (
      <div className={cn('py-8 text-center', className)}>
        <p className="text-muted-foreground text-sm">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Reviews List */}
      <div className="space-y-4">
        {reviews.map((review) => (
          <ReviewDisplay
            key={review.id}
            review={review}
            showUser={true}
            showDate={true}
            showCourse={false}
          />
        ))}
      </div>

      {/* Pagination */}
      {showPagination && pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between border-t pt-4">
          <div className="text-muted-foreground text-sm">
            Showing {(currentPage - 1) * itemsPerPage + 1} to{' '}
            {Math.min(currentPage * itemsPerPage, pagination.totalItems)} of{' '}
            {pagination.totalItems} reviews
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage === 1 || isFetching}
            >
              Previous
            </Button>

            <span className="px-2 text-muted-foreground text-sm">
              Page {currentPage} of {pagination.totalPages}
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((prev) => prev + 1)}
              disabled={currentPage >= pagination.totalPages || isFetching}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
