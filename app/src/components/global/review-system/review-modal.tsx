'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/sonner';
import { Textarea } from '@/components/ui/textarea';
import { useCreateReview, useUpdateReview } from '@/hooks/review';
import { useEffect, useState } from 'react';
import { InteractiveRating } from './interactive-rating';
import type { ReviewModalProps } from './types';

export function ReviewModal({
  isOpen,
  onClose,
  courseId,
  courseTitle = 'Course',
  existingReview,
  onReviewSubmitted,
  onReviewUpdated,
}: ReviewModalProps) {
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [errors, setErrors] = useState<{
    rating?: string;
    reviewText?: string;
  }>({});

  const createReviewMutation = useCreateReview();
  const updateReviewMutation = useUpdateReview();

  const isEditing = !!existingReview;
  const isSubmitting =
    createReviewMutation.isPending || updateReviewMutation.isPending;

  // Initialize form with existing review data
  useEffect(() => {
    if (isOpen) {
      if (existingReview) {
        setRating(existingReview.ratingValue);
        setReviewText(existingReview.reviewText || '');
      } else {
        setRating(0);
        setReviewText('');
      }
      setErrors({});
    }
  }, [existingReview, isOpen]);

  const validateForm = () => {
    const newErrors: { rating?: string; reviewText?: string } = {};

    if (rating === 0) {
      newErrors.rating = 'Please select a rating';
    }

    if (reviewText.trim().length > 2000) {
      newErrors.reviewText = 'Review text must be less than 2000 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      const reviewData = {
        courseId,
        ratingValue: rating,
        reviewText: reviewText.trim() || undefined,
      };

      if (isEditing && existingReview) {
        const updatedReview = await updateReviewMutation.mutateAsync({
          reviewId: existingReview.id,
          data: {
            ratingValue: rating,
            reviewText: reviewText.trim() || undefined,
          },
        });

        toast.success('Review updated successfully!');
        onReviewUpdated?.(updatedReview);
      } else {
        const newReview = await createReviewMutation.mutateAsync(reviewData);
        toast.success('Review submitted successfully!');
        onReviewSubmitted?.(newReview);
      }

      handleClose();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : `Failed to ${isEditing ? 'update' : 'submit'} review`
      );
    }
  };

  const handleClose = () => {
    setRating(0);
    setReviewText('');
    setErrors({});
    onClose();
  };

  const isFormValid = rating > 0 && reviewText.trim().length <= 2000;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-[95vw] max-w-md sm:w-full">
        <DialogHeader>
          <DialogTitle className="text-left">Rate this Course</DialogTitle>
          <p className="text-left text-muted-foreground text-sm">
            Share your experience with "{courseTitle}"
          </p>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Rating Section */}
          <div className="space-y-3">
            <Label className="font-medium text-sm">
              Rating <span className="text-destructive">*</span>
            </Label>
            <InteractiveRating
              rating={rating}
              onRatingChange={setRating}
              size="lg"
              disabled={isSubmitting}
              error={errors.rating}
            />
          </div>

          {/* Review Text Section */}
          <div className="space-y-3">
            <Label htmlFor="reviewText" className="font-medium text-sm">
              Your Review (Optional)
            </Label>
            <Textarea
              id="reviewText"
              placeholder="Share your thoughts about this course..."
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              className={`min-h-[100px] resize-none ${
                errors.reviewText ? 'border-destructive' : ''
              }`}
              maxLength={2000}
              disabled={isSubmitting}
            />
            <div className="flex justify-between text-muted-foreground text-xs">
              <span>{errors.reviewText || ''}</span>
              <span>{reviewText.length}/2000</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={!isFormValid || isSubmitting}
            className="min-w-[100px]"
          >
            {isSubmitting
              ? isEditing
                ? 'Updating...'
                : 'Submitting...'
              : isEditing
                ? 'Update Review'
                : 'Submit Review'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
