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
  /**
   * Controls button behavior for users with existing reviews
   * - 'add-only': Hide button if user has existing review (default)
   * - 'add-and-edit': Show button for both creating and editing reviews
   * - 'edit-only': Only show button if user has existing review
   */
  mode?: 'add-only' | 'add-and-edit' | 'edit-only';
  /**
   * Custom text for the button when adding a review
   */
  addText?: string;
  /**
   * Custom text for the button when editing a review
   */
  editText?: string;
  /**
   * Show rating stars in the button when user has existing review
   */
  showRatingInButton?: boolean;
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
