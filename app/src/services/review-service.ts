import { type ApiClientResponse, apiClient } from '@/lib/api';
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
import { ADMIN_REVIEWS_BASE_PATH, REVIEWS_BASE_PATH } from './constants';

/**
 * Create a new review
 */
export const createReview = async (
  data: CreateReviewData,
  headers?: HeadersInit
): Promise<ApiClientResponse<Review>> => {
  try {
    const response = await apiClient<Review>(REVIEWS_BASE_PATH, {
      method: 'POST',
      body: data,
      headers,
    });

    return {
      data: response.data,
      error: null,
      status: response.status,
      success: true,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to create review',
      status: 500,
      success: false,
    };
  }
};

/**
 * Update user's review
 */
export const updateReview = async (
  reviewId: string,
  data: UpdateReviewData,
  headers?: HeadersInit
): Promise<ApiClientResponse<Review>> => {
  try {
    const response = await apiClient<Review>(
      `${REVIEWS_BASE_PATH}/${reviewId}`,
      {
        method: 'PATCH',
        body: data,
        headers,
      }
    );

    return {
      data: response.data,
      error: null,
      status: response.status,
      success: true,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to update review',
      status: 500,
      success: false,
    };
  }
};

/**
 * Delete user's review
 */
export const deleteReview = async (
  reviewId: string,
  headers?: HeadersInit
): Promise<ApiClientResponse<{ message: string }>> => {
  try {
    const response = await apiClient<{ message: string }>(
      `${REVIEWS_BASE_PATH}/${reviewId}`,
      {
        method: 'DELETE',
        headers,
      }
    );

    return {
      data: response.data,
      error: null,
      status: response.status,
      success: true,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to delete review',
      status: 500,
      success: false,
    };
  }
};

/**
 * Get reviews for a course
 */
export const getCourseReviews = async (
  courseId: string,
  params?: { skip?: number; take?: number },
  headers?: HeadersInit
): Promise<ApiClientResponse<ReviewResponse>> => {
  try {
    const response = await apiClient<ReviewResponse>(
      `${REVIEWS_BASE_PATH}/course/${courseId}`,
      {
        params,
        headers,
      }
    );

    return {
      data: response.data,
      error: null,
      status: response.status,
      success: true,
    };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to fetch course reviews',
      status: 500,
      success: false,
    };
  }
};

/**
 * Get user's review for a specific course
 */
export const getUserCourseReview = async (
  courseId: string,
  headers?: HeadersInit
): Promise<ApiClientResponse<Review>> => {
  try {
    const response = await apiClient<Review>(
      `${REVIEWS_BASE_PATH}/my-review/${courseId}`,
      {
        headers,
      }
    );

    return {
      data: response.data,
      error: null,
      status: response.status,
      success: true,
    };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error ? error.message : 'Failed to fetch user review',
      status: 500,
      success: false,
    };
  }
};

// Admin functions

/**
 * Get all reviews (admin only)
 */
export const getAllReviews = async (
  params?: ReviewQueryParams,
  headers?: HeadersInit
): Promise<ApiClientResponse<ReviewResponse>> => {
  try {
    const response = await apiClient<ReviewResponse>(ADMIN_REVIEWS_BASE_PATH, {
      params,
      headers,
    });

    return {
      data: response.data,
      error: null,
      status: response.status,
      success: true,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to fetch reviews',
      status: 500,
      success: false,
    };
  }
};

/**
 * Get review by ID (admin only)
 */
export const getReviewById = async (
  reviewId: string,
  headers?: HeadersInit
): Promise<ApiClientResponse<ReviewWithDetails>> => {
  try {
    const response = await apiClient<ReviewWithDetails>(
      `${ADMIN_REVIEWS_BASE_PATH}/${reviewId}`,
      {
        headers,
      }
    );

    return {
      data: response.data,
      error: null,
      status: response.status,
      success: true,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to fetch review',
      status: 500,
      success: false,
    };
  }
};

/**
 * Update review visibility (admin only)
 */
export const updateReviewVisibility = async (
  reviewId: string,
  data: UpdateReviewVisibilityData,
  headers?: HeadersInit
): Promise<ApiClientResponse<Review>> => {
  try {
    const response = await apiClient<Review>(
      `${ADMIN_REVIEWS_BASE_PATH}/${reviewId}/visibility`,
      {
        method: 'PATCH',
        body: data,
        headers,
      }
    );

    return {
      data: response.data,
      error: null,
      status: response.status,
      success: true,
    };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to update review visibility',
      status: 500,
      success: false,
    };
  }
};

/**
 * Delete review (admin only)
 */
export const deleteReviewAdmin = async (
  reviewId: string,
  headers?: HeadersInit
): Promise<ApiClientResponse<{ message: string }>> => {
  try {
    const response = await apiClient<{ message: string }>(
      `${ADMIN_REVIEWS_BASE_PATH}/${reviewId}`,
      {
        method: 'DELETE',
        headers,
      }
    );

    return {
      data: response.data,
      error: null,
      status: response.status,
      success: true,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to delete review',
      status: 500,
      success: false,
    };
  }
};

/**
 * Get review statistics (admin only)
 */
export const getReviewStatistics = async (
  headers?: HeadersInit
): Promise<ApiClientResponse<ReviewStatistics>> => {
  try {
    const response = await apiClient<ReviewStatistics>(
      `${ADMIN_REVIEWS_BASE_PATH}/stats/overview`,
      {
        headers,
      }
    );

    return {
      data: response.data,
      error: null,
      status: response.status,
      success: true,
    };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to fetch review statistics',
      status: 500,
      success: false,
    };
  }
};
