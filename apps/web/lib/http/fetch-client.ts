import { refreshSession } from '@/app/(server)/actions/auth/refresh';
import { getAuthenticatedSession } from '@/app/(server)/actions/auth/session';
import { CLIENT_CONSTANTS } from '@/lib/constants/client';
import type { ClientSession } from '@learnify/types';
import {
  ApiError,
  AuthenticationError,
  BadrequestError,
  ForbiddenError,
  NetworkError,
  NotFoundError,
  UnauthorizedError,
} from './errors';

interface FetchOptions extends RequestInit {
  baseURL?: string;
  retry?: boolean;
}

interface ErrorDetail {
  message: string;
}

interface ErrorResponse {
  error?: {
    message?: string;
    errors?: ErrorDetail[] | ErrorDetail;
  };
  message?: string;
}

// Client-side refresh token state
let refreshPromise: Promise<ClientSession | null> | null = null;

async function handleResponse<T>(response: Response): Promise<T> {
  if (response.ok) {
    // Check if there's actually content to parse
    const contentType = response.headers.get('content-type');
    if (contentType?.includes('application/json')) {
      return response.json();
    }
    return null as T;
  }

  let errorData: ErrorResponse = {};
  try {
    if (response.headers.get('content-type')?.includes('application/json')) {
      errorData = await response.json();
    } else {
      errorData = { message: await response.text() };
    }
  } catch (_e) {
    errorData = { message: 'Failed to parse error response' };
  }

  // Extract error message using a helper function
  const extractErrorMessage = (
    data: ErrorResponse,
    defaultMessage: string
  ): string => {
    const errors = data.error?.errors;

    if (Array.isArray(errors) && errors.length > 0) {
      return errors[0].message;
    }

    if (errors && !Array.isArray(errors)) {
      return errors.message;
    }

    return data.error?.message || data.message || defaultMessage;
  };

  const errorMessage = extractErrorMessage(
    errorData,
    `HTTP Error ${response.status}`
  );

  // Enhanced error mapping with specific error classes
  const errorMap: Record<number, new (message: string) => Error> = {
    400: BadrequestError,
    401: UnauthorizedError,
    403: ForbiddenError,
    404: NotFoundError,
  };

  const ErrorClass = errorMap[response.status];
  if (ErrorClass) {
    throw new ErrorClass(errorMessage);
  }

  // Handle specific ranges of status codes
  if (response.status >= 500) {
    throw new ApiError(
      'Server error occurred. Please try again later.',
      response.status,
      errorData
    );
  }

  // Generic error for unhandled status codes
  throw new ApiError(errorMessage, response.status, errorData);
}

export async function fetchClient<T>(
  url: string,
  options: FetchOptions = {}
): Promise<T> {
  const {
    baseURL = CLIENT_CONSTANTS.BACKEND_URL,
    retry = true,
    headers = {},
    ...config
  } = options;

  const session = await getAuthenticatedSession();
  const fullUrl = url.startsWith('http') ? url : `${baseURL}${url}`;

  try {
    const response = await fetch(fullUrl, {
      ...config,
      headers: {
        'Content-Type': 'application/json',
        ...(session && { Authorization: `Bearer ${session.accessToken}` }),
        ...headers,
      },
    });

    // Handle 401 with retry
    if (response.status === 401 && retry) {
      if (!refreshPromise) {
        refreshPromise = refreshSession().finally(() => {
          refreshPromise = null;
        });
      }

      const newSession = await refreshPromise;

      if (!newSession) {
        throw new AuthenticationError('Session expired');
      }

      // Retry the original request with new token
      return fetchClient<T>(url, {
        ...options,
        retry: false,
        headers: {
          ...headers,
          Authorization: `Bearer ${newSession.accessToken}`,
        },
      });
    }

    return handleResponse<T>(response);
  } catch (error) {
    if (error instanceof AuthenticationError || error instanceof ApiError) {
      throw error;
    }
    throw new NetworkError('Network request failed');
  }
}

// Type-safe utility methods
export const http = {
  get: <T>(url: string, options?: FetchOptions) =>
    fetchClient<T>(url, { ...options, method: 'GET' }),

  post: <T>(url: string, data?: unknown, options?: FetchOptions) =>
    fetchClient<T>(url, {
      ...options,
      method: 'POST',
      body: JSON.stringify(data),
    }),

  put: <T>(url: string, data?: unknown, options?: FetchOptions) =>
    fetchClient<T>(url, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  patch: <T>(url: string, data?: unknown, options?: FetchOptions) =>
    fetchClient<T>(url, {
      ...options,
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: <T>(url: string, options?: FetchOptions) =>
    fetchClient<T>(url, { ...options, method: 'DELETE' }),
};
