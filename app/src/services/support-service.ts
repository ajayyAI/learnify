import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse, PaginationMeta } from '@/lib/api/types';
import type {
  ContactMessage,
  ContactMessagesResponse,
  Feedback,
  FeedbackResponse,
  RawSupportApiResponse,
  SupportQueryParams,
} from '@/types';
import { SUPPORT_ADMIN_BASE_PATH, SUPPORT_BASE_PATH } from './constants';

// Type definitions for form data
export interface ContactFormData {
  name: string;
  email: string;
  message: string;
  token: string;
  [key: string]: unknown;
}

/**
 * Simplified feedback metadata interface
 */
export interface FeedbackMetadata {
  url?: string;
  timestamp?: string;
}

/**
 * Feedback form data interface
 */
export interface FeedbackFormData {
  name?: string;
  email: string;
  message: string;
  sentiment?: string;
  metadata?: FeedbackMetadata;
  [key: string]: unknown;
}

/**
 * Submit a contact form
 * @param data Contact form data
 * @returns Response from the API
 */
export const submitContactForm = async (
  data: ContactFormData
): Promise<ApiClientResponse<void>> => {
  try {
    // First validate the Turnstile token
    const tokenValidation = await fetch('/api/turnstile/validate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token: data.token }),
    });

    const tokenResult = await tokenValidation.json();

    if (!tokenResult.success) {
      return {
        data: null,
        error: 'Security verification failed. Please try again.',
        status: 400,
        success: false,
      };
    }

    // If token is valid, proceed with form submission
    // Remove token from data
    const { token, ...formData } = data;
    const response = await apiClient<void>(`${SUPPORT_BASE_PATH}/contact`, {
      method: 'POST',
      body: formData,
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
      error:
        error instanceof Error
          ? error.message
          : 'Failed to submit contact form',
      status: 500,
      success: false,
    };
  }
};

/**
 * Submit feedback
 * @param data Feedback form data
 * @returns Response from the API
 */
export const submitFeedback = async (
  data: FeedbackFormData
): Promise<ApiClientResponse<void>> => {
  try {
    const response = await apiClient<void>(`${SUPPORT_BASE_PATH}/feedback`, {
      method: 'POST',
      body: data,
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
      error:
        error instanceof Error ? error.message : 'Failed to submit feedback',
      status: 500,
      success: false,
    };
  }
};

/**
 * Transform raw API response to frontend format
 */
const transformSupportApiResponse = <T>(
  rawResponse: RawSupportApiResponse<T>
): { items: T[]; pagination: PaginationMeta } => {
  const { items, total, skip, take } = rawResponse;
  const page = Math.floor(skip / take) + 1;
  const totalPages = Math.ceil(total / take);

  return {
    items,
    pagination: {
      page,
      limit: take,
      totalItems: total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
};

/**
 * Get all contact messages (admin only)
 * @param params Query parameters for filtering and pagination
 * @param headers Optional headers for authentication
 * @returns Paginated list of contact messages
 */
export const getAllContactMessages = async (
  params?: SupportQueryParams,
  headers?: HeadersInit
): Promise<ApiClientResponse<ContactMessagesResponse>> => {
  try {
    const response = await apiClient<RawSupportApiResponse<ContactMessage>>(
      `${SUPPORT_ADMIN_BASE_PATH}/contact`,
      {
        params,
        headers,
      }
    );

    if (response.data) {
      const transformedData = transformSupportApiResponse(response.data);
      return {
        data: transformedData,
        error: null,
        status: response.status,
        success: true,
      };
    }

    return {
      data: null,
      error: response.error,
      status: response.status,
      success: false,
    };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to fetch contact messages',
      status: 500,
      success: false,
    };
  }
};

/**
 * Get all feedback submissions (admin only)
 * @param params Query parameters for filtering and pagination
 * @param headers Optional headers for authentication
 * @returns Paginated list of feedback submissions
 */
export const getAllFeedback = async (
  params?: SupportQueryParams,
  headers?: HeadersInit
): Promise<ApiClientResponse<FeedbackResponse>> => {
  try {
    const response = await apiClient<RawSupportApiResponse<Feedback>>(
      `${SUPPORT_ADMIN_BASE_PATH}/feedback`,
      {
        params,
        headers,
      }
    );

    if (response.data) {
      const transformedData = transformSupportApiResponse(response.data);
      return {
        data: transformedData,
        error: null,
        status: response.status,
        success: true,
      };
    }

    return {
      data: null,
      error: response.error,
      status: response.status,
      success: false,
    };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error ? error.message : 'Failed to fetch feedback',
      status: 500,
      success: false,
    };
  }
};

/**
 * Mark a contact message as read (admin only)
 * @param id Contact message ID
 * @param headers Optional headers for authentication
 * @returns Updated contact message
 */
export const markContactMessageAsRead = async (
  id: string,
  headers?: HeadersInit
): Promise<ApiClientResponse<ContactMessage>> => {
  try {
    const response = await apiClient<ContactMessage>(
      `${SUPPORT_ADMIN_BASE_PATH}/contact/${id}/read`,
      {
        method: 'PATCH',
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
          : 'Failed to mark contact message as read',
      status: 500,
      success: false,
    };
  }
};

/**
 * Mark a feedback submission as read (admin only)
 * @param id Feedback ID
 * @param headers Optional headers for authentication
 * @returns Updated feedback
 */
export const markFeedbackAsRead = async (
  id: string,
  headers?: HeadersInit
): Promise<ApiClientResponse<Feedback>> => {
  try {
    const response = await apiClient<Feedback>(
      `${SUPPORT_ADMIN_BASE_PATH}/feedback/${id}/read`,
      {
        method: 'PATCH',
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
          : 'Failed to mark feedback as read',
      status: 500,
      success: false,
    };
  }
};
