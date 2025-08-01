'use client';

import { Button } from '@/components/ui/button';
import type { Review } from '@/types';
import { Loader2 } from 'lucide-react';
import { ReviewCard } from './review-card';

interface ReviewGridProps {
  reviews: Review[];
  isLoading: boolean;
  error: Error | null;
}

export const ReviewGrid = ({ reviews, isLoading, error }: ReviewGridProps) => {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="ml-2 text-muted-foreground text-sm">
          Loading reviews...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-8 text-center">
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

  return (
    <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
      {reviews.map((review) => (
        <ReviewCard key={review.id} review={review} />
      ))}
    </div>
  );
};
