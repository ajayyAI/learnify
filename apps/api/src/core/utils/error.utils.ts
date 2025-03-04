import { HttpStatus } from "@nestjs/common";
import { ApiError, ErrorCode } from "@learnify/types";

/**
 * Maps HTTP status codes to application-specific error codes
 */
export function mapHttpStatusToErrorCode(status: number): ErrorCode {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return ErrorCode.INVALID_REQUEST;
    case HttpStatus.UNAUTHORIZED:
      return ErrorCode.UNAUTHORIZED;
    case HttpStatus.FORBIDDEN:
      return ErrorCode.FORBIDDEN;
    case HttpStatus.NOT_FOUND:
      return ErrorCode.NOT_FOUND;
    case HttpStatus.CONFLICT:
      return ErrorCode.CONFLICT;
    case HttpStatus.UNPROCESSABLE_ENTITY:
      return ErrorCode.VALIDATION_ERROR;
    case HttpStatus.TOO_MANY_REQUESTS:
      return ErrorCode.TOO_MANY_REQUESTS;
    case HttpStatus.SERVICE_UNAVAILABLE:
      return ErrorCode.SERVICE_UNAVAILABLE;
    case HttpStatus.GATEWAY_TIMEOUT:
      return ErrorCode.EXTERNAL_SERVICE_ERROR;
    case HttpStatus.BAD_GATEWAY:
      return ErrorCode.EXTERNAL_SERVICE_ERROR;
    default:
      return status >= 500
        ? ErrorCode.INTERNAL_ERROR
        : ErrorCode.INVALID_REQUEST;
  }
}

/**
 * Creates a standardized API error object
 */
export function createApiError(
  code: ErrorCode | string,
  message: string,
  details?: string,
  errors?: Array<{ field: string; message: string; code: string }>,
): ApiError {
  return {
    code,
    message,
    ...(details && { details }),
    ...(errors && errors.length > 0 && { errors }),
  };
}

/**
 * Creates a fallback error response for when error handling itself fails
 */
export function createFallbackError(): ApiError {
  return {
    code: ErrorCode.INTERNAL_ERROR,
    message: "Internal server error",
  };
}

/**
 * Safely extracts error message from an exception
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  return "Unknown error";
}

/**
 * Safely extracts error stack from an exception
 */
export function getErrorStack(error: unknown): string | undefined {
  if (error instanceof Error) {
    return error.stack;
  }

  return undefined;
}

/**
 * Determines if detailed error information should be exposed
 * based on the current environment
 */
export function shouldExposeErrorDetails(): boolean {
  return process.env.NODE_ENV !== "production";
}
