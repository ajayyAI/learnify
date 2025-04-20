/**
 * Query parameters for API requests
 */
export interface ApiQueryParams {
  readonly [key: string]: string | number | boolean | undefined;
}

/**
 * Pagination query parameters
 */
export interface PaginationParams extends ApiQueryParams {
  readonly page?: number;
  readonly limit?: number;
}

/**
 * Options for API requests
 */
export interface ApiRequestOptions {
  readonly method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  readonly headers?: HeadersInit;
  readonly body?: Record<string, unknown>;
  readonly params?: ApiQueryParams;
  readonly cache?: RequestCache;
  readonly signal?: AbortSignal;
}

/**
 * Response from the API client
 */
export interface ApiClientResponse<T> {
  readonly data: T | null;
  readonly error: string | null;
  readonly errorDetails?: {
    readonly message: string;
    readonly code: string;
    readonly details?: string[];
  } | null;
  readonly status: number;
  readonly success?: boolean;
}

/**
 * Pagination metadata
 */
export interface PaginationMeta {
  readonly page: number;
  readonly limit: number;
  readonly totalItems: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPreviousPage: boolean;
}

/**
 * Transformed paginated response for client use
 */
export interface TransformedPaginatedResponse<T> {
  readonly items: T[];
  readonly pagination: PaginationMeta;
}

export interface ApiMutationResponse<T> {
  readonly success: boolean;
  readonly data: T | null;
  readonly error?: {
    readonly message: string;
    readonly code?: string;
  };
  readonly message?: string;
  readonly status: number;
  readonly pagination?: PaginationMeta;
}
