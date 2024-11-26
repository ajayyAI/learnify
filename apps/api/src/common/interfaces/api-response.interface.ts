import { HttpStatus } from "@nestjs/common";

export enum ErrorCode {
  // Validation Errors (400)
  VALIDATION_ERROR = "VALIDATION_ERROR",
  INVALID_REQUEST = "INVALID_REQUEST",
  
  // Authentication Errors (401)
  UNAUTHORIZED = "UNAUTHORIZED",
  INVALID_CREDENTIALS = "INVALID_CREDENTIALS",
  TOKEN_EXPIRED = "TOKEN_EXPIRED",
  
  // Authorization Errors (403)
  FORBIDDEN = "FORBIDDEN",
  INSUFFICIENT_PERMISSIONS = "INSUFFICIENT_PERMISSIONS",
  
  // Not Found (404)
  NOT_FOUND = "NOT_FOUND",
  RESOURCE_NOT_FOUND = "RESOURCE_NOT_FOUND",
  
  // Conflict Errors (409)
  CONFLICT = "CONFLICT",
  DUPLICATE_ENTRY = "DUPLICATE_ENTRY",
  RESOURCE_EXISTS = "RESOURCE_EXISTS",
  
  // Business Logic Errors (422)
  BUSINESS_ERROR = "BUSINESS_ERROR",
  INVALID_STATE = "INVALID_STATE",
  
  // Rate Limiting (429)
  TOO_MANY_REQUESTS = "TOO_MANY_REQUESTS",
  
  // Server Errors (500)
  INTERNAL_ERROR = "INTERNAL_ERROR",
  DATABASE_ERROR = "DATABASE_ERROR",
  EXTERNAL_SERVICE_ERROR = "EXTERNAL_SERVICE_ERROR",
  
  // Service Unavailable (503)
  SERVICE_UNAVAILABLE = "SERVICE_UNAVAILABLE"
}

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

export interface ApiResponseMeta {
  timestamp: string;
  requestId: string;
  path: string;
  method: string;
  statusCode: HttpStatus;
  processingTime?: number;
  pagination?: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  [key: string]: unknown;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta: ApiResponseMeta;
}
