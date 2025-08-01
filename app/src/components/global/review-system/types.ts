import type { Review } from '@/types';

export interface ReviewButtonProps {
  courseId: string;
  courseTitle?: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
  disabled?: boolean;
  onReviewSubmitted?: (review: Review) => void;
  onReviewUpdated?: (review: Review) => void;
}

export interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  courseTitle?: string;
  existingReview?: Review | null;
  onReviewSubmitted?: (review: Review) => void;
  onReviewUpdated?: (review: Review) => void;
}

export interface InteractiveRatingProps {
  rating: number;
  onRatingChange: (rating: number) => void;
  maxStars?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  disabled?: boolean;

  error?: string;
}

export interface ReviewDisplayProps {
  review: Review;
  showCourse?: boolean;
  showUser?: boolean;
  showDate?: boolean;
  className?: string;
  onEdit?: () => void;
  onDelete?: () => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export interface ReviewListProps {
  courseId: string;
  showPagination?: boolean;
  itemsPerPage?: number;
  className?: string;
  emptyMessage?: string;
}
