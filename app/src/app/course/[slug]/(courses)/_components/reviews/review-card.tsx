'use client';

import { RelativeDate } from '@/components/global/date';
import { RatingStars } from '@/components/global/rating-star';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { Review } from '@/types';
import { memo, useState } from 'react';
import { getUserInitials } from './utils';

interface ReviewCardProps {
  review: Review;
}

const TRUNCATE_LENGTH = 200;

const ReviewCardComponent = ({ review }: ReviewCardProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const shouldTruncate =
    review.reviewText && review.reviewText.length > TRUNCATE_LENGTH;
  const displayText =
    shouldTruncate && !isExpanded
      ? `${review.reviewText?.slice(0, TRUNCATE_LENGTH)}...`
      : review.reviewText;

  return (
    <div className="space-y-4 rounded-lg border bg-card p-4">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Avatar className="h-12 w-12">
          <AvatarImage src={review.user.image || undefined} />
          <AvatarFallback className="bg-muted font-medium text-muted-foreground">
            {getUserInitials(review.user.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2">
            <h4 className="truncate font-semibold text-sm">
              {review.user.name}
            </h4>
          </div>
          <div className="mb-2 flex items-center gap-2">
            <RatingStars rating={review.ratingValue} className="text-sm" />
            <span className="text-muted-foreground text-xs">
              <RelativeDate date={review.createdAt} />
            </span>
          </div>
        </div>
      </div>

      {/* Review Text */}
      {review.reviewText && (
        <div className="text-foreground text-sm leading-relaxed">
          <p>{displayText}</p>
          {shouldTruncate && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="mt-1 font-medium text-foreground text-sm underline hover:no-underline"
            >
              {isExpanded ? 'Show less' : 'Show more'}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const ReviewCard = memo(ReviewCardComponent);
