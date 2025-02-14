import { StarIcon } from 'lucide-react';
import type * as React from 'react';

export interface RatingStarsProps {
  rating: number;
  reviews?: number;
  maxStars?: number;
  className?: string;
}

export const RatingStars: React.FC<RatingStarsProps> = ({
  rating,
  reviews,
  maxStars = 5,
  className = '',
}) => {
  const roundedRating = Math.round(rating * 2) / 2;
  const fullStars = Math.floor(roundedRating);
  const hasHalfStar = roundedRating - fullStars === 0.5;

  return (
    <div
      className={`flex items-center ${className}`}
      aria-label={`Rating: ${rating.toFixed(1)} out of ${maxStars} with ${reviews} reviews`}
    >
      <div className="flex items-center">
        {Array.from({ length: maxStars }).map((_, i) => {
          if (i < fullStars) {
            return (
              <StarIcon
                key={i}
                fill="currentColor"
                stroke="#eab308"
                className="h-4 w-4 text-yellow-500"
                aria-hidden="true"
              />
            );
          }
          if (i === fullStars && hasHalfStar) {
            return (
              <div key={i} className="relative h-4 w-4">
                <StarIcon
                  fill="none"
                  stroke="#eab308"
                  className="h-4 w-4 text-gray-300"
                  aria-hidden="true"
                />
                <div
                  className="absolute top-0 left-0 h-4 overflow-hidden"
                  style={{ width: '50%' }}
                >
                  <StarIcon
                    fill="currentColor"
                    stroke="#eab308"
                    className="h-4 w-4 text-yellow-500"
                    aria-hidden="true"
                  />
                </div>
              </div>
            );
          }
          return (
            <StarIcon
              key={i}
              fill="none"
              stroke="#eab308"
              className="h-4 w-4 text-gray-300"
              aria-hidden="true"
            />
          );
        })}
      </div>
      {reviews && (
        <span className="ml-2 text-muted-foreground text-sm">
          ({reviews.toLocaleString()})
        </span>
      )}
    </div>
  );
};
