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

  // Better Auth specific error codes
  AUTH_USER_ALREADY_EXISTS = 'USER_ALREADY_EXISTS',
  AUTH_EMAIL_NOT_VERIFIED = 'EMAIL_NOT_VERIFIED',
  AUTH_INVALID_EMAIL_OR_PASSWORD = 'INVALID_EMAIL_OR_PASSWORD',
  AUTH_PASSWORD_TOO_WEAK = 'PASSWORD_TOO_WEAK',
  AUTH_PASSWORD_COMPROMISED = 'PASSWORD_COMPROMISED',
  AUTH_ACCOUNT_NOT_LINKED = 'ACCOUNT_NOT_LINKED',
  AUTH_OAUTH_ERROR = 'OAUTH_ERROR',
  AUTH_MAGIC_LINK_EXPIRED = 'MAGIC_LINK_EXPIRED',
  AUTH_OTP_EXPIRED = 'OTP_EXPIRED',
  AUTH_OTP_INVALID = 'OTP_INVALID',
  AUTH_MAX_ATTEMPTS_EXCEEDED = 'MAX_ATTEMPTS_EXCEEDED',
  AUTH_SESSION_EXPIRED = 'SESSION_EXPIRED',
  AUTH_TWO_FACTOR_REQUIRED = 'TWO_FACTOR_REQUIRED',
}
