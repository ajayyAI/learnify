import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse } from '@/lib/api/types';
import { SUPPORT_BASE_PATH } from './constants';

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
    const response = await apiClient<void>(`${SUPPORT_BASE_PATH}/contact`, {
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
