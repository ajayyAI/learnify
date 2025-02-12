import { StarIcon } from 'lucide-react';
import type * as React from 'react';

export interface RatingStarsProps {
  rating: number;
  reviews: number;
  maxStars?: number;
  className?: string;
}

export const RatingStars: React.FC<RatingStarsProps> = ({
  rating,
  reviews,
  maxStars = 5,
  className = '',
}) => {
  const stars = Array.from({ length: maxStars });

  return (
    <div
      className={`flex items-center ${className}`}
      aria-label={`Rating: ${rating.toFixed(1)} out of ${maxStars} with ${reviews} reviews`}
    >
      <div className="flex items-center">
        {stars.map((_, i) => (
          <StarIcon
            key={i}
            className={`h-4 w-4 ${
              i < Math.floor(rating) ? 'text-yellow-400' : 'text-gray-300'
            }`}
            aria-hidden="true"
          />
        ))}
      </div>
      <span className="ml-2 text-muted-foreground text-sm">
        ({reviews.toLocaleString()})
      </span>
    </div>
  );
};
