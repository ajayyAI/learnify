'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Review } from '@/types';
import { Edit3 } from 'lucide-react';
import { memo, useState } from 'react';
import type React from 'react';
import { ReviewModal } from './review-modal';

interface EditReviewButtonProps {
  review: Review;
  courseTitle?: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
  disabled?: boolean;
  onReviewUpdated?: (review: Review) => void;
  children?: React.ReactNode;
}

const EditReviewButtonComponent = ({
  review,
  courseTitle,
  variant = 'ghost',
  size = 'sm',
  className,
  disabled = false,
  onReviewUpdated,
  children,
}: EditReviewButtonProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleReviewUpdated = (updatedReview: Review) => {
    onReviewUpdated?.(updatedReview);
    setIsModalOpen(false);
  };

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={handleOpenModal}
        disabled={disabled}
        className={cn('inline-flex items-center gap-2', className)}
        aria-label="Edit review"
      >
        {children || (
          <>
            <Edit3 className="h-4 w-4" />
            <span>Edit</span>
          </>
        )}
      </Button>

      <ReviewModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        courseId={review.courseId}
        courseTitle={courseTitle || review.course.title}
        existingReview={review}
        onReviewUpdated={handleReviewUpdated}
      />
    </>
  );
};

export const EditReviewButton = memo(EditReviewButtonComponent);
