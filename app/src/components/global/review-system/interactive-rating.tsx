'use client';

import { cn } from '@/lib/utils';
import { StarIcon } from 'lucide-react';
import type { InteractiveRatingProps } from './types';

export function InteractiveRating({
  rating,
  onRatingChange,
  maxStars = 5,
  size = 'md',
  className,
  disabled = false,
  error,
}: InteractiveRatingProps) {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
  };

  const handleStarClick = (starRating: number) => {
    if (disabled) return;
    onRatingChange(starRating);
  };

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center gap-1">
        {Array.from({ length: maxStars }).map((_, index) => {
          const starRating = index + 1;
          const isActive = starRating <= rating;

          return (
            <button
              key={index}
              type="button"
              onClick={() => handleStarClick(starRating)}
              disabled={disabled}
              className={cn(
                'transition-colors duration-200 focus:outline-none',
                disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
              )}
              aria-label={`Rate ${starRating} out of ${maxStars} stars`}
            >
              <StarIcon
                className={cn(
                  sizeClasses[size],
                  'transition-colors duration-200',
                  isActive
                    ? 'fill-yellow-500 text-yellow-500'
                    : 'fill-none text-gray-300'
                )}
                stroke="currentColor"
                strokeWidth={1.5}
              />
            </button>
          );
        })}
      </div>

      {error && (
        <p className="text-destructive text-sm" role="alert">
          {error}
        </p>
      )}

      {rating > 0 && (
        <p className="text-muted-foreground text-sm">
          {rating} out of {maxStars} star{rating !== 1 ? 's' : ''}
        </p>
      )}
    </div>
  );
}
