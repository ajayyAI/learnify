import { PUBLIC } from '@/lib/env/client';
import type { ApiResponse, PaginatedResponse } from './api.response.type';
import type {
  ApiClientResponse,
  ApiQueryParams,
  ApiRequestOptions,
  TransformedPaginatedResponse,
} from './types';

let sessionExpiryHandler: (() => void) | null = null;

export const setSessionExpiryHandler = (handler: () => void) => {
  sessionExpiryHandler = handler;
};

const handleSessionExpiry = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('auth-session');
    sessionStorage.removeItem('auth-session');
  }

  if (sessionExpiryHandler) {
    sessionExpiryHandler();
  } else if (typeof window !== 'undefined') {
    const currentPath = window.location.pathname;
    window.location.href = `/sign-in?callbackUrl=${encodeURIComponent(currentPath)}&reason=session-expired`;
  }
};

/**
 * Builds a URL with query parameters
 * @param url - Base URL
 * @param params - Query parameters
 * @returns Full URL with query parameters
 */
const buildUrl = (url: string, params?: ApiQueryParams): string => {
  if (!params) return url;

  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) {
      queryParams.append(key, String(value));
    }
  });

  const queryString = queryParams.toString();
  return queryString ? `${url}?${queryString}` : url;
};

/**
 * Handles API requests with standardized error handling
 * @param path - API endpoint path
 * @param options - Request options
 * @returns Standardized response object
 */
export const apiClient = async <T>(
  path: string,
  options: ApiRequestOptions = {}
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
): Promise<ApiClientResponse<T>> => {
  const {
    method = 'GET',
    headers = {},
    body,
    params,
    cache = 'default',
    signal,
  } = options;

  const baseUrl = PUBLIC.BACKEND_URL;
  const url = buildUrl(`${baseUrl}${path}`, params);

  try {
    const requestHeaders: HeadersInit = {
      'Content-Type': 'application/json',
      ...headers,
    };

    const requestOptions: RequestInit = {
      method,
      headers: requestHeaders,
      credentials: 'include',
      cache,
      signal,
    };

    if (body && ['POST', 'PUT', 'PATCH'].includes(method)) {
      requestOptions.body = JSON.stringify(body);
    }

    const response = await fetch(url, requestOptions);

    if (response.status === 401) {
      handleSessionExpiry();
      return {
        data: null,
        error: 'Your session has expired. Please sign in again.',
        errorDetails: {
          message: 'Session expired',
          code: 'SESSION_EXPIRED',
          details: ['Your session has expired. Please sign in again.'],
        },
        status: 401,
        success: false,
      };
    }

    const contentType = response.headers.get('content-type');

    if (contentType?.includes('application/json')) {
      const responseData: ApiResponse<T> = await response.json();
      if (responseData.success) {
        return {
          data: responseData.data,
          error: null,
          errorDetails: null,
          status: response.status,
          success: true,
        };
      }

      // Extract structured error information
      let errorMessage = 'Unknown error occurred';
      let errorDetails: {
        message: string;
        code: string;
        details: string[];
      } | null = null;

      if (responseData.error) {
        errorMessage = responseData.error.message || errorMessage;
        const errorCode = responseData.error.code || 'ERROR';

        if (responseData.error.details) {
          const detailsArray = Array.isArray(responseData.error.details)
            ? responseData.error.details
            : [responseData.error.details];

          errorDetails = {
            message: errorMessage,
            code: errorCode,
            details: detailsArray,
          };
        } else if (
          responseData.error.errors &&
          Array.isArray(responseData.error.errors)
        ) {
          errorDetails = {
            message: errorMessage,
            code: errorCode,
            details: responseData.error.errors.map((err) =>
              typeof err === 'string' ? err : `${err.field}: ${err.message}`
            ),
          };
        }
      }

      return {
        data: null,
        error: errorMessage,
        errorDetails,
        status: response.status,
        success: false,
      };
    }

    if (!response.ok) {
      return {
        data: null,
        error: `HTTP error: ${response.status} ${response.statusText}`,
        errorDetails: null,
        status: response.status,
        success: false,
      };
    }

    // For non-JSON responses that are successful
    return {
      data: null,
      error: null,
      errorDetails: null,
      status: response.status,
      success: true,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Network error occurred',
      errorDetails: null,
      status: 500,
      success: false,
    };
  }
};

/**
 * Transforms paginated response to a standardized format
 * @param response - API response containing paginated data
 * @returns Transformed paginated response
 */
export const transformPaginatedResponse = <T>(
  response: ApiResponse<PaginatedResponse<T>>
): TransformedPaginatedResponse<T> => {
  return {
    items: response.data?.items || [],
    pagination: response.data?.meta.pagination || {
      page: 1,
      limit: 10,
      totalItems: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };
};
