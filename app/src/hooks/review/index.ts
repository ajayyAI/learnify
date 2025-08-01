import { REVIEW_KEYS } from '@/constants/queries';
import {
  createReview,
  deleteReview,
  deleteReviewAdmin,
  getAllReviews,
  getCourseReviews,
  getReviewById,
  getReviewStatistics,
  getUserCourseReview,
  updateReview,
  updateReviewVisibility,
} from '@/services/review-service';
import type {
  CreateReviewData,
  Review,
  ReviewQueryParams,
  ReviewResponse,
  ReviewStatistics,
  ReviewWithDetails,
  UpdateReviewData,
  UpdateReviewVisibilityData,
} from '@/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// User review hooks

/**
 * Hook for creating a review
 */
export const useCreateReview = () => {
  const queryClient = useQueryClient();

  return useMutation<Review, Error, CreateReviewData>({
    mutationFn: async (data: CreateReviewData) => {
      const response = await createReview(data);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to create review');
      }
      return response.data;
    },
    onSuccess: (data) => {
      // Invalidate course reviews
      queryClient.invalidateQueries({
        queryKey: REVIEW_KEYS.course.all(data.courseId),
      });
      // Invalidate user's review for this course (both old and new cache keys)
      queryClient.invalidateQueries({
        queryKey: REVIEW_KEYS.user.course(data.userId, data.courseId),
      });
      queryClient.invalidateQueries({
        queryKey: REVIEW_KEYS.user.course('current', data.courseId),
      });
      // Invalidate admin reviews if needed
      queryClient.invalidateQueries({
        queryKey: REVIEW_KEYS.admin.lists(),
      });
    },
  });
};

/**
 * Hook for updating a review
 */
export const useUpdateReview = () => {
  const queryClient = useQueryClient();

  return useMutation<
    Review,
    Error,
    { reviewId: string; data: UpdateReviewData }
  >({
    mutationFn: async ({ reviewId, data }) => {
      const response = await updateReview(reviewId, data);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to update review');
      }
      return response.data;
    },
    onSuccess: (data) => {
      // Invalidate course reviews
      queryClient.invalidateQueries({
        queryKey: REVIEW_KEYS.course.all(data.courseId),
      });
      // Invalidate user's review for this course (both old and new cache keys)
      queryClient.invalidateQueries({
        queryKey: REVIEW_KEYS.user.course(data.userId, data.courseId),
      });
      queryClient.invalidateQueries({
        queryKey: REVIEW_KEYS.user.course('current', data.courseId),
      });
      // Invalidate admin reviews if needed
      queryClient.invalidateQueries({
        queryKey: REVIEW_KEYS.admin.lists(),
      });
    },
  });
};

/**
 * Hook for deleting a review
 */
export const useDeleteReview = () => {
  const queryClient = useQueryClient();

  return useMutation<{ message: string }, Error, string>({
    mutationFn: async (reviewId: string) => {
      const response = await deleteReview(reviewId);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to delete review');
      }
      return response.data;
    },
    onSuccess: () => {
      // Invalidate all review queries
      queryClient.invalidateQueries({
        queryKey: REVIEW_KEYS.all,
      });
    },
  });
};

/**
 * Hook for fetching course reviews
 */
export const useCourseReviews = (
  courseId: string,
  params?: { skip?: number; take?: number }
) => {
  return useQuery<ReviewResponse, Error>({
    queryKey: REVIEW_KEYS.course.list(courseId, params || {}),
    queryFn: async () => {
      const response = await getCourseReviews(courseId, params);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch course reviews');
      }
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
  });
};

/**
 * Hook for fetching user's review for a course
 */
export const useUserCourseReview = (courseId: string, userId?: string) => {
  return useQuery<Review, Error>({
    queryKey: REVIEW_KEYS.user.course(userId || 'current', courseId),
    queryFn: async () => {
      const response = await getUserCourseReview(courseId);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch user review');
      }
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
  });
};

// Admin review hooks

/**
 * Hook for fetching all reviews (admin only)
 */
export const useGetAllReviews = (params?: ReviewQueryParams) => {
  return useQuery<ReviewResponse, Error>({
    queryKey: REVIEW_KEYS.admin.list((params || {}) as Record<string, unknown>),
    queryFn: async () => {
      const response = await getAllReviews(params);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch reviews');
      }
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
  });
};

/**
 * Hook for fetching review by ID (admin only)
 */
export const useGetReviewById = (reviewId: string) => {
  return useQuery<ReviewWithDetails, Error>({
    queryKey: REVIEW_KEYS.admin.detail(reviewId),
    queryFn: async () => {
      const response = await getReviewById(reviewId);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch review');
      }
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
  });
};

/**
 * Hook for updating review visibility (admin only)
 */
export const useUpdateReviewVisibility = () => {
  const queryClient = useQueryClient();

  return useMutation<
    Review,
    Error,
    { reviewId: string; data: UpdateReviewVisibilityData }
  >({
    mutationFn: async ({ reviewId, data }) => {
      const response = await updateReviewVisibility(reviewId, data);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to update review visibility');
      }
      return response.data;
    },
    onSuccess: () => {
      // Invalidate all review queries
      queryClient.invalidateQueries({
        queryKey: REVIEW_KEYS.all,
      });
    },
  });
};

/**
 * Hook for deleting review (admin only)
 */
export const useDeleteReviewAdmin = () => {
  const queryClient = useQueryClient();

  return useMutation<{ message: string }, Error, string>({
    mutationFn: async (reviewId: string) => {
      const response = await deleteReviewAdmin(reviewId);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to delete review');
      }
      return response.data;
    },
    onSuccess: () => {
      // Invalidate all review queries
      queryClient.invalidateQueries({
        queryKey: REVIEW_KEYS.all,
      });
    },
  });
};

/**
 * Hook for fetching review statistics (admin only)
 */
export const useGetReviewStatistics = () => {
  return useQuery<ReviewStatistics, Error>({
    queryKey: REVIEW_KEYS.admin.stats(),
    queryFn: async () => {
      const response = await getReviewStatistics();
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch review statistics');
      }
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
  });
};
