'use client';

import { Button } from '@/components/ui/button';
import { useUserCourseReview } from '@/hooks/review';
import { useSession } from '@/hooks/session';
import { cn } from '@/lib/utils';
import type { Review } from '@/types';
import { StarIcon } from 'lucide-react';
import { memo, useState } from 'react';
import { ReviewModal } from './review-modal';
import type { ReviewButtonProps } from './types';

const ReviewButtonComponent = ({
  courseId,
  courseTitle,
  variant = 'outline',
  size = 'sm',
  className,
  disabled = false,
  onReviewSubmitted,
  onReviewUpdated,
}: ReviewButtonProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { user } = useSession();

  // Only fetch user's review if user is authenticated
  const {
    data: existingReview,
    isLoading,
    error,
  } = useUserCourseReview(courseId);

  // Don't render if user is not authenticated
  if (!user) {
    return null;
  }

  // Don't render while loading
  if (isLoading) {
    return null;
  }

  // If user already has a review, don't show the button
  if (existingReview && !error) {
    return null;
  }

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleReviewSubmitted = (review: Review) => {
    onReviewSubmitted?.(review);
  };

  const handleReviewUpdated = (review: Review) => {
    onReviewUpdated?.(review);
  };

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={handleOpenModal}
        disabled={disabled}
        className={cn('inline-flex items-center gap-2', className)}
        aria-label="Leave a rating"
      >
        <StarIcon className="h-4 w-4" />
        <span className="hidden sm:inline">Leave a Rating</span>
        <span className="sm:hidden">Rate</span>
      </Button>

      <ReviewModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        courseId={courseId}
        courseTitle={courseTitle}
        existingReview={null}
        onReviewSubmitted={handleReviewSubmitted}
        onReviewUpdated={handleReviewUpdated}
      />
    </>
  );
};

// Memoize the component to prevent unnecessary re-renders
export const ReviewButton = memo(ReviewButtonComponent);
