export interface Review {
  id: string;
  courseId: string;
  userId: string;
  ratingValue: number;
  reviewText?: string;
  isVisible: boolean;
  helpfulCount: number;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    image?: string;
  };
  course: {
    id: string;
    title: string;
    slug: string;
  };
}

export interface ReviewWithDetails extends Review {
  user: Review['user'] & {
    role: string;
  };
  course: Review['course'] & {
    averageRating: number;
    reviewCount: number;
  };
}

export interface ReviewResponse {
  items: Review[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface ReviewStatistics {
  totalReviews: number;
  visibleReviews: number;
  hiddenReviews: number;
  averageRating: number;
  ratingDistribution: Record<number, number>;
}

export interface CreateReviewData extends Record<string, unknown> {
  courseId: string;
  ratingValue: number;
  reviewText?: string;
}

export interface UpdateReviewData extends Record<string, unknown> {
  ratingValue?: number;
  reviewText?: string;
}

export interface UpdateReviewVisibilityData extends Record<string, unknown> {
  isVisible: boolean;
}

export interface ReviewQueryParams
  extends Record<string, string | number | boolean | undefined> {
  readonly skip?: number;
  readonly take?: number;
  readonly courseId?: string;
  readonly isVisible?: boolean;
}
