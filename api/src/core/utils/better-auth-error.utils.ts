import { ErrorCode } from '@/core/types';
import { HttpStatus } from '@nestjs/common';

/**
 * Better Auth error code to internal error code mapping
 */
export const BETTER_AUTH_ERROR_MAP: Record<
  string,
  {
    errorCode: ErrorCode;
    statusCode: HttpStatus;
    message: string;
  }
> = {
  // User registration errors
  USER_ALREADY_EXISTS: {
    errorCode: ErrorCode.AUTH_USER_ALREADY_EXISTS,
    statusCode: HttpStatus.CONFLICT,
    message: 'An account with this email already exists',
  },

  // Authentication errors
  INVALID_EMAIL_OR_PASSWORD: {
    errorCode: ErrorCode.AUTH_INVALID_EMAIL_OR_PASSWORD,
    statusCode: HttpStatus.UNAUTHORIZED,
    message: 'Invalid email or password',
  },
  INVALID_CREDENTIALS: {
    errorCode: ErrorCode.AUTH_INVALID_EMAIL_OR_PASSWORD,
    statusCode: HttpStatus.UNAUTHORIZED,
    message: 'Invalid credentials provided',
  },

  // Email verification errors
  EMAIL_NOT_VERIFIED: {
    errorCode: ErrorCode.AUTH_EMAIL_NOT_VERIFIED,
    statusCode: HttpStatus.FORBIDDEN,
    message: 'Please verify your email address before signing in',
  },
  VERIFICATION_TOKEN_EXPIRED: {
    errorCode: ErrorCode.TOKEN_EXPIRED,
    statusCode: HttpStatus.BAD_REQUEST,
    message: 'Email verification link has expired',
  },
  INVALID_VERIFICATION_TOKEN: {
    errorCode: ErrorCode.INVALID_REQUEST,
    statusCode: HttpStatus.BAD_REQUEST,
    message: 'Invalid verification link',
  },

  // Password related errors
  PASSWORD_TOO_WEAK: {
    errorCode: ErrorCode.AUTH_PASSWORD_TOO_WEAK,
    statusCode: HttpStatus.BAD_REQUEST,
    message: 'Password does not meet security requirements',
  },
  PASSWORD_COMPROMISED: {
    errorCode: ErrorCode.AUTH_PASSWORD_COMPROMISED,
    statusCode: HttpStatus.BAD_REQUEST,
    message:
      'This password has been compromised. Please choose a different password',
  },

  // OAuth errors
  OAUTH_ACCOUNT_NOT_LINKED: {
    errorCode: ErrorCode.AUTH_ACCOUNT_NOT_LINKED,
    statusCode: HttpStatus.BAD_REQUEST,
    message:
      'This account is not linked. Please sign in with your original method first',
  },
  OAUTH_ERROR: {
    errorCode: ErrorCode.AUTH_OAUTH_ERROR,
    statusCode: HttpStatus.BAD_REQUEST,
    message: 'Social authentication failed. Please try again',
  },

  // Magic link errors
  MAGIC_LINK_EXPIRED: {
    errorCode: ErrorCode.AUTH_MAGIC_LINK_EXPIRED,
    statusCode: HttpStatus.BAD_REQUEST,
    message: 'Magic link has expired. Please request a new one',
  },

  // OTP errors
  OTP_EXPIRED: {
    errorCode: ErrorCode.AUTH_OTP_EXPIRED,
    statusCode: HttpStatus.BAD_REQUEST,
    message: 'Verification code has expired. Please request a new one',
  },
  OTP_INVALID: {
    errorCode: ErrorCode.AUTH_OTP_INVALID,
    statusCode: HttpStatus.BAD_REQUEST,
    message: 'Invalid verification code',
  },
  MAX_ATTEMPTS_EXCEEDED: {
    errorCode: ErrorCode.AUTH_MAX_ATTEMPTS_EXCEEDED,
    statusCode: HttpStatus.TOO_MANY_REQUESTS,
    message: 'Too many attempts. Please try again later',
  },

  // Session errors
  SESSION_EXPIRED: {
    errorCode: ErrorCode.AUTH_SESSION_EXPIRED,
    statusCode: HttpStatus.UNAUTHORIZED,
    message: 'Your session has expired. Please sign in again',
  },
  UNAUTHORIZED: {
    errorCode: ErrorCode.UNAUTHORIZED,
    statusCode: HttpStatus.UNAUTHORIZED,
    message: 'Authentication required',
  },

  // Two-factor authentication
  TWO_FACTOR_REQUIRED: {
    errorCode: ErrorCode.AUTH_TWO_FACTOR_REQUIRED,
    statusCode: HttpStatus.ACCEPTED,
    message: 'Two-factor authentication required',
  },

  // Generic errors
  BAD_REQUEST: {
    errorCode: ErrorCode.INVALID_REQUEST,
    statusCode: HttpStatus.BAD_REQUEST,
    message: 'Invalid request',
  },
  FORBIDDEN: {
    errorCode: ErrorCode.FORBIDDEN,
    statusCode: HttpStatus.FORBIDDEN,
    message: 'Access denied',
  },
  NOT_FOUND: {
    errorCode: ErrorCode.NOT_FOUND,
    statusCode: HttpStatus.NOT_FOUND,
    message: 'Resource not found',
  },
};

/**
 * Check if an error is a Better Auth APIError
 */
export function isBetterAuthError(error: unknown): boolean {
  return (
    error &&
    typeof error === 'object' &&
    'status' in error &&
    'message' in error &&
    'code' in error
  );
}

/**
 * Extract Better Auth error information
 */
export function extractBetterAuthError(error: unknown): {
  code: string;
  message: string;
  status: number;
} | null {
  if (!isBetterAuthError(error)) {
    return null;
  }

  const authError = error as {
    code?: string;
    message: string;
    status: number;
  };

  return {
    code: authError.code || 'UNKNOWN_AUTH_ERROR',
    message: authError.message,
    status: authError.status,
  };
}

/**
 * Map Better Auth error to internal error format
 */
export function mapBetterAuthError(error: unknown): {
  errorCode: ErrorCode;
  statusCode: HttpStatus;
  message: string;
} {
  const authError = extractBetterAuthError(error);

  if (!authError) {
    return {
      errorCode: ErrorCode.INTERNAL_ERROR,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
    };
  }

  const mapping = BETTER_AUTH_ERROR_MAP[authError.code];

  if (mapping) {
    return mapping;
  }

  // Fallback based on status code
  switch (authError.status) {
    case 400:
      return {
        errorCode: ErrorCode.INVALID_REQUEST,
        statusCode: HttpStatus.BAD_REQUEST,
        message: authError.message || 'Bad request',
      };
    case 401:
      return {
        errorCode: ErrorCode.UNAUTHORIZED,
        statusCode: HttpStatus.UNAUTHORIZED,
        message: authError.message || 'Unauthorized',
      };
    case 403:
      return {
        errorCode: ErrorCode.FORBIDDEN,
        statusCode: HttpStatus.FORBIDDEN,
        message: authError.message || 'Forbidden',
      };
    case 404:
      return {
        errorCode: ErrorCode.NOT_FOUND,
        statusCode: HttpStatus.NOT_FOUND,
        message: authError.message || 'Not found',
      };
    case 409:
      return {
        errorCode: ErrorCode.CONFLICT,
        statusCode: HttpStatus.CONFLICT,
        message: authError.message || 'Conflict',
      };
    case 429:
      return {
        errorCode: ErrorCode.TOO_MANY_REQUESTS,
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        message: authError.message || 'Too many requests',
      };
    default:
      return {
        errorCode: ErrorCode.INTERNAL_ERROR,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: authError.message || 'Internal server error',
      };
  }
}
