/**
 * Unified error handling utilities for consistent error management across components
 */

/**
 * Standard error interface for application errors
 */
export interface AppError {
  message: string;
  code?: string;
  originalError?: unknown;
}

/**
 * Create a standardized application error from any error type
 * @param error - Original error (can be any type)
 * @param defaultMessage - Fallback message if error doesn't have one
 * @param errorCode - Optional error code for categorization
 */
export function createAppError(
  error: unknown,
  defaultMessage = 'An unexpected error occurred',
  errorCode?: string
): AppError {
  // Handle Error objects
  if (error instanceof Error) {
    return {
      message: error.message || defaultMessage,
      code: errorCode,
      originalError: error,
    };
  }

  // Handle string errors
  if (typeof error === 'string') {
    return {
      message: error || defaultMessage,
      code: errorCode,
    };
  }

  // Handle objects with message property
  if (error && typeof error === 'object' && 'message' in error) {
    return {
      message:
        String((error as { message: unknown }).message) || defaultMessage,
      code: errorCode,
      originalError: error,
    };
  }

  // Default case
  return {
    message: defaultMessage,
    code: errorCode,
    originalError: error,
  };
}

/**
 * Error categories for better organization
 */
export enum ErrorCategory {
  NETWORK = 'network',
  CONTENT = 'content',
  PLAYBACK = 'playback',
  PERMISSION = 'permission',
  UNKNOWN = 'unknown',
}

/**
 * Categorize errors based on their characteristics
 * @param error - The error to categorize
 */
export function categorizeError(error: unknown): ErrorCategory {
  const appError = createAppError(error);
  const message = appError.message.toLowerCase();

  // Network errors
  if (
    message.includes('network') ||
    message.includes('connection') ||
    message.includes('offline') ||
    message.includes('fetch')
  ) {
    return ErrorCategory.NETWORK;
  }

  // Content errors
  if (
    message.includes('content') ||
    message.includes('load') ||
    message.includes('not found') ||
    message.includes('404')
  ) {
    return ErrorCategory.CONTENT;
  }

  // Playback errors
  if (
    message.includes('playback') ||
    message.includes('video') ||
    message.includes('audio') ||
    message.includes('media') ||
    message.includes('play')
  ) {
    return ErrorCategory.PLAYBACK;
  }

  // Permission errors
  if (
    message.includes('permission') ||
    message.includes('access') ||
    message.includes('denied') ||
    message.includes('unauthorized')
  ) {
    return ErrorCategory.PERMISSION;
  }

  return ErrorCategory.UNKNOWN;
}

/**
 * Get user-friendly error message based on error category
 * @param error - The original error
 */
export function getUserFriendlyErrorMessage(error: unknown): string {
  const appError = createAppError(error);
  const category = categorizeError(error);

  switch (category) {
    case ErrorCategory.NETWORK:
      return 'Network connection issue. Please check your internet connection and try again.';
    case ErrorCategory.CONTENT:
      return 'Content could not be loaded. Please try again later.';
    case ErrorCategory.PLAYBACK:
      return 'Media playback error. The content may be unavailable or in an unsupported format.';
    case ErrorCategory.PERMISSION:
      return "You don't have permission to access this content.";
    default:
      return appError.message;
  }
}
