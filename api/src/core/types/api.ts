import { HttpStatus } from '@nestjs/common';

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export interface ValidationWarning {
  field: string;
  message: string;
  code: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export interface ApiError {
  code: ErrorCode | string;
  message: string;
  details?: string;
  errors?: ValidationError[];
  stack?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface RateLimitMeta {
  limit: number;
  remaining: number;
  reset: number;
}

export interface ApiResponseMeta {
  timestamp: string;
  requestId: string;
  path: string;
  method: string;
  statusCode: HttpStatus;
  processingTime: number;
  pagination?: PaginationMeta;
  apiVersion?: string;
  rateLimit?: RateLimitMeta;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error?: ApiError;
  meta: ApiResponseMeta;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: { pagination: PaginationMeta };
}

export enum ErrorCode {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INVALID_REQUEST = 'INVALID_REQUEST',

  UNAUTHORIZED = 'UNAUTHORIZED',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',

  FORBIDDEN = 'FORBIDDEN',
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',

  NOT_FOUND = 'NOT_FOUND',
  RESOURCE_NOT_FOUND = 'RESOURCE_NOT_FOUND',
  CONFLICT = 'CONFLICT',
  DUPLICATE_ENTRY = 'DUPLICATE_ENTRY',
  RESOURCE_EXISTS = 'RESOURCE_EXISTS',

  BUSINESS_ERROR = 'BUSINESS_ERROR',
  INVALID_STATE = 'INVALID_STATE',

  TOO_MANY_REQUESTS = 'TOO_MANY_REQUESTS',

  INTERNAL_ERROR = 'INTERNAL_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR',
  EXTERNAL_SERVICE_ERROR = 'EXTERNAL_SERVICE_ERROR',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
}
