import type { HttpStatus } from './http';
import type { ErrorCode } from './http';

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export interface ApiError {
  code: ErrorCode | string;
  message: string;
  details?: string;
  errors?: ValidationError[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ApiResponseMeta {
  timestamp: string;
  requestId: string;
  path: string;
  method: string;
  statusCode: HttpStatus;
  processingTime?: number;
  pagination?: PaginationMeta;
  [key: string]: unknown;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta: ApiResponseMeta;
}
