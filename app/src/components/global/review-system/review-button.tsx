'use client';

import { Button } from '@/components/ui/button';
import { useUserCourseReview } from '@/hooks/review';
import { useSession } from '@/hooks/session';
import { cn } from '@/lib/utils';
import type { Review } from '@/types';
import { Edit3, StarIcon } from 'lucide-react';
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
  mode = 'add-only',
  addText,
  editText,
  showRatingInButton = false,
}: ReviewButtonProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { user } = useSession();

  // Only fetch user's review if user is authenticated
  const {
    data: existingReview,
    isLoading,
    error,
  } = useUserCourseReview(courseId, user?.id);

  // Don't render if user is not authenticated
  if (!user) {
    return null;
  }

  // Don't render while loading
  if (isLoading) {
    return null;
  }

  const hasExistingReview = existingReview && !error;

  // Determine if button should be shown based on mode
  const shouldShowButton = () => {
    switch (mode) {
      case 'add-only':
        return !hasExistingReview;
      case 'edit-only':
        return hasExistingReview;
      case 'add-and-edit':
        return true;
      default:
        return !hasExistingReview;
    }
  };

  if (!shouldShowButton()) {
    return null;
  }

  const isEditMode = hasExistingReview;
  const buttonText = isEditMode
    ? editText || 'Edit Rating'
    : addText || 'Leave a Rating';

  const shortButtonText = isEditMode ? 'Edit' : 'Rate';
  const icon = isEditMode ? Edit3 : StarIcon;
  const IconComponent = icon;

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleReviewSubmitted = (review: Review) => {
    setIsModalOpen(false);
    onReviewSubmitted?.(review);
  };

  const handleReviewUpdated = (review: Review) => {
    setIsModalOpen(false);
    onReviewUpdated?.(review);
  };

  // Render stars for existing rating if enabled
  const renderRatingStars = () => {
    if (!showRatingInButton || !hasExistingReview) return null;

    const rating = existingReview.ratingValue;
    return (
      <div className="flex items-center gap-1">
        {Array.from({ length: 5 }, (_, i) => (
          <StarIcon
            key={i}
            className={cn(
              'h-3 w-3',
              i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
            )}
          />
        ))}
      </div>
    );
  };

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={handleOpenModal}
        disabled={disabled}
        className={cn('inline-flex items-center gap-2', className)}
        aria-label={isEditMode ? 'Edit your rating' : 'Leave a rating'}
      >
        <IconComponent className="h-4 w-4" />
        <span className="hidden sm:inline">{buttonText}</span>
        <span className="sm:hidden">{shortButtonText}</span>
        {renderRatingStars()}
      </Button>

      <ReviewModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        courseId={courseId}
        courseTitle={courseTitle}
        existingReview={hasExistingReview ? existingReview : null}
        onReviewSubmitted={handleReviewSubmitted}
        onReviewUpdated={handleReviewUpdated}
      />
    </>
  );
};

// Memoize the component to prevent unnecessary re-renders
export const ReviewButton = memo(ReviewButtonComponent);
