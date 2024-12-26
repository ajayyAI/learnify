import { CLIENT_CONSTANTS } from '@/lib/constants/client';
import { getSession } from '../session';
import {
  ApiError,
  AuthenticationError,
  ForbiddenError,
  NetworkError,
  UnauthorizedError,
} from './errors';

interface FetchOptions extends RequestInit {
  baseURL?: string;
  retry?: boolean;
}

interface RefreshTokenResponse {
  success: boolean;
  data?: {
    accessToken: string;
    refreshToken: string;
  };
  error?: {
    message: string;
  };
}

let isRefreshing = false;
let refreshPromise: Promise<RefreshTokenResponse> | null = null;

async function refreshAccessToken(): Promise<RefreshTokenResponse> {
  // If already refreshing, wait for the existing promise
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  isRefreshing = true;

  try {
    const session = await getSession();

    if (!session) {
      throw new AuthenticationError('No session found');
    }

    // Make the refresh token request
    const response = await fetch(
      `${CLIENT_CONSTANTS.BACKEND_URL}/api/v1/auth/refresh`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.refreshToken}`,
        },
      }
    );

    if (!response.ok) {
      throw new AuthenticationError('Failed to refresh token');
    }

    const data = (await response.json()) as RefreshTokenResponse;

    if (!data.success || !data.data) {
      throw new AuthenticationError(
        data.error?.message || 'Failed to refresh token'
      );
    }

    // Update the session with new tokens
    await fetch('/api/auth/update', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        accessToken: data.data.accessToken,
        refreshToken: data.data.refreshToken,
      }),
    });

    return data;
  } finally {
    isRefreshing = false;
    refreshPromise = null;
  }
}

async function handleResponse(response: Response) {
  if (response.ok) {
    return response.json();
  }

  const errorData = await response.json().catch(() => ({}));

  switch (response.status) {
    case 401:
      throw new UnauthorizedError(errorData.message);
    case 403:
      throw new ForbiddenError(errorData.message);
    default:
      throw new ApiError(
        errorData.message || 'An error occurred',
        response.status,
        errorData
      );
  }
}

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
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

  const session = await getSession();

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
      try {
        const refreshResponse = await refreshAccessToken();
        if (!refreshResponse.success) {
          throw new AuthenticationError('Failed to refresh token');
        }

        // Retry the original request with new token
        return fetchClient(url, { ...options, retry: false });
      } catch (error) {
        if (error instanceof AuthenticationError) {
          // Handle authentication failure (e.g., redirect to login)
          throw error;
        }
        throw new NetworkError('Failed to refresh authentication');
      }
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
