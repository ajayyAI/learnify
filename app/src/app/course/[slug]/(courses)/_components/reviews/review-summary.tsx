'use client';
import { Star } from 'lucide-react';

interface ReviewSummaryProps {
  averageRating: number;
  totalReviews: number;
}

export const ReviewSummary = ({
  averageRating,
  totalReviews,
}: ReviewSummaryProps) => {
  const formatReviewCount = (count: number) => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    }
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
  };

  return (
    <div className="mb-6">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Star
          className="h-5 w-5 fill-yellow-500 text-yellow-500"
          aria-hidden="true"
        />
        <h3 className="font-bold text-xl sm:text-2xl">
          {averageRating.toFixed(1)} course rating
        </h3>
        <span
          className="text-lg text-muted-foreground sm:text-xl"
          aria-hidden="true"
        >
          •
        </span>
        <span className="font-medium text-lg sm:text-xl">
          {formatReviewCount(totalReviews)} ratings
        </span>
      </div>
    </div>
  );
};
