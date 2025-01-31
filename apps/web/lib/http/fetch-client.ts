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

// Client-side refresh token state
let refreshPromise: Promise<ClientSession | null> | null = null;

async function handleResponse(response: Response) {
  if (response.ok) {
    return response.json();
  }
  const errorData = await response.json().catch(() => ({}));

  switch (response.status) {
    case 400:
      throw new BadrequestError(
        errorData.error?.errors?.[0]?.message ||
          errorData.error?.errors?.message ||
          errorData.error?.message ||
          'Bad request'
      );
    case 401:
      throw new UnauthorizedError(errorData.message || 'Unauthorized');
    case 403:
      throw new ForbiddenError(errorData.message || 'Forbidden');
    case 404:
      throw new NotFoundError(errorData.message || 'Not found');
    default:
      throw new ApiError(
        errorData.message || 'An error occurred',
        response.status,
        errorData
      );
  }
}

export async function fetchClient(
  url: string,
  options: FetchOptions = {}
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
): Promise<any> {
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
      // Use existing refresh promise if one exists
      if (!refreshPromise) {
        refreshPromise = refreshSession().finally(() => {
          refreshPromise = null;
        });
      }

      // Wait for the refresh to complete
      const newSession = await refreshPromise;

      if (!newSession) {
        // Don't call deleteSession here, just throw the error
        throw new AuthenticationError('Session expired');
      }

      // Retry the original request with new token
      return fetchClient(url, {
        ...options,
        retry: false, // Prevent infinite retry loops
        headers: {
          ...headers,
          Authorization: `Bearer ${newSession.accessToken}`,
        },
      });
    }

    return handleResponse(response);
  } catch (error) {
    if (error instanceof AuthenticationError) {
      throw error;
    }
    if (error instanceof ApiError) {
      throw error;
    }
    throw new NetworkError('Failed to fetch');
  }
}

// Utility methods for common HTTP methods
export const http = {
  get: <T>(url: string, options?: FetchOptions) =>
    fetchClient(url, { ...options, method: 'GET' }) as Promise<T>,

  post: <T>(url: string, data?: unknown, options?: FetchOptions) =>
    fetchClient(url, {
      ...options,
      method: 'POST',
      body: JSON.stringify(data),
    }) as Promise<T>,

  put: <T>(url: string, data?: unknown, options?: FetchOptions) =>
    fetchClient(url, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(data),
    }) as Promise<T>,

  patch: <T>(url: string, data?: unknown, options?: FetchOptions) =>
    fetchClient(url, {
      ...options,
      method: 'PATCH',
      body: JSON.stringify(data),
    }) as Promise<T>,

  delete: <T>(url: string, options?: FetchOptions) =>
    fetchClient(url, { ...options, method: 'DELETE' }) as Promise<T>,
};
