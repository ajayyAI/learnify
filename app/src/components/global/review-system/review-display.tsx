'use client';

import { RatingStars } from '@/components/global/rating-star';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Edit3, Trash2, User } from 'lucide-react';
import { memo } from 'react';
import type { ReviewDisplayProps } from './types';

const ReviewDisplayComponent = ({
  review,
  showCourse = false,
  showUser = true,
  showDate = true,
  className,
  onEdit,
  onDelete,
  canEdit = false,
  canDelete = false,
}: ReviewDisplayProps) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className={cn('space-y-3 rounded-lg border bg-card p-4', className)}>
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {showUser && (
            <div className="flex items-center gap-2">
              {review.user.image ? (
                <div
                  className="h-8 w-8 rounded-full bg-center bg-cover"
                  style={{ backgroundImage: `url(${review.user.image})` }}
                  aria-label={review.user.name}
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                  <User className="h-4 w-4 text-muted-foreground" />
                </div>
              )}
              <div>
                <p className="font-medium text-sm">{review.user.name}</p>
                {showDate && (
                  <p className="text-muted-foreground text-xs">
                    {formatDate(review.createdAt)}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        {(canEdit || canDelete) && (
          <div className="flex items-center gap-1">
            {canEdit && onEdit && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onEdit}
                className="h-8 w-8 p-0"
                aria-label="Edit review"
              >
                <Edit3 className="h-3 w-3" />
              </Button>
            )}
            {canDelete && onDelete && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onDelete}
                className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                aria-label="Delete review"
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Course Info (if shown) */}
      {showCourse && (
        <div className="text-muted-foreground text-sm">
          Course: <span className="font-medium">{review.course.title}</span>
        </div>
      )}

      {/* Rating */}
      <div className="flex items-center gap-2">
        <RatingStars rating={review.ratingValue} className="text-sm" />
        <span className="text-muted-foreground text-sm">
          {review.ratingValue}/5
        </span>
      </div>

      {/* Review Text */}
      {review.reviewText && (
        <div className="text-sm leading-relaxed">
          <p>{review.reviewText}</p>
        </div>
      )}

      {/* Helpful Count (if applicable) */}
      {review.helpfulCount > 0 && (
        <div className="text-muted-foreground text-xs">
          {review.helpfulCount} people found this helpful
        </div>
      )}

      {/* Updated indicator */}
      {review.updatedAt !== review.createdAt && (
        <div className="text-muted-foreground text-xs">
          Updated {formatDate(review.updatedAt)}
        </div>
      )}
    </div>
  );
};

export const ReviewDisplay = memo(ReviewDisplayComponent);
