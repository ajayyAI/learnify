/**
 * Better Auth error handling utilities for client-side
 */

export interface BetterAuthError {
  code?: string;
  message: string;
  status?: number;
}

export interface BetterAuthErrorContext {
  error: BetterAuthError;
  response?: Response;
}

/**
 * Better Auth error codes mapping to user-friendly messages
 */
export const BETTER_AUTH_ERROR_MESSAGES: Record<
  string,
  {
    title: string;
    message: string;
    action?: string;
  }
> = {
  // User registration errors
  USER_ALREADY_EXISTS: {
    title: 'Account Already Exists',
    message: 'An account with this email address already exists.',
    action: 'Try signing in instead, or use a different email address.',
  },

  // Authentication errors
  INVALID_EMAIL_OR_PASSWORD: {
    title: 'Invalid Credentials',
    message: 'The email or password you entered is incorrect.',
    action: 'Please check your credentials and try again.',
  },
  INVALID_CREDENTIALS: {
    title: 'Invalid Credentials',
    message: 'The credentials you provided are not valid.',
    action: 'Please check your information and try again.',
  },

  // Email verification errors
  EMAIL_NOT_VERIFIED: {
    title: 'Email Verification Required',
    message: 'Please verify your email address before signing in.',
    action: 'Check your inbox for a verification email.',
  },
  VERIFICATION_TOKEN_EXPIRED: {
    title: 'Verification Link Expired',
    message: 'Your email verification link has expired.',
    action: 'Request a new verification email.',
  },
  INVALID_VERIFICATION_TOKEN: {
    title: 'Invalid Verification Link',
    message: 'This verification link is not valid or has already been used.',
    action: 'Request a new verification email.',
  },

  // Password related errors
  PASSWORD_TOO_WEAK: {
    title: 'Password Too Weak',
    message: 'Your password does not meet the security requirements.',
    action:
      'Use at least 8 characters with a mix of letters, numbers, and symbols.',
  },
  PASSWORD_COMPROMISED: {
    title: 'Password Compromised',
    message: 'This password has been found in data breaches and is not secure.',
    action: 'Please choose a different, more secure password.',
  },

  // OAuth errors
  OAUTH_ACCOUNT_NOT_LINKED: {
    title: 'Account Not Linked',
    message: 'This social account is not linked to your profile.',
    action: 'Sign in with your original method first, then link your accounts.',
  },
  OAUTH_ERROR: {
    title: 'Social Sign-In Failed',
    message: 'There was a problem with social authentication.',
    action: 'Please try again or use email and password.',
  },

  // Magic link errors
  MAGIC_LINK_EXPIRED: {
    title: 'Magic Link Expired',
    message: 'Your magic link has expired.',
    action: 'Request a new magic link.',
  },

  // OTP errors
  OTP_EXPIRED: {
    title: 'Verification Code Expired',
    message: 'Your verification code has expired.',
    action: 'Request a new verification code.',
  },
  OTP_INVALID: {
    title: 'Invalid Verification Code',
    message: 'The verification code you entered is not correct.',
    action: 'Please check the code and try again.',
  },
  MAX_ATTEMPTS_EXCEEDED: {
    title: 'Too Many Attempts',
    message: 'You have exceeded the maximum number of attempts.',
    action: 'Please wait before trying again.',
  },

  // Session errors
  SESSION_EXPIRED: {
    title: 'Session Expired',
    message: 'Your session has expired for security reasons.',
    action: 'Please sign in again.',
  },
  UNAUTHORIZED: {
    title: 'Authentication Required',
    message: 'You need to be signed in to access this resource.',
    action: 'Please sign in to continue.',
  },

  // Two-factor authentication
  TWO_FACTOR_REQUIRED: {
    title: 'Two-Factor Authentication Required',
    message: 'Please complete two-factor authentication.',
    action: 'Enter your authentication code.',
  },
};

/**
 * Check if an error is from Better Auth
 */
export function isBetterAuthError(
  error: unknown
): error is BetterAuthErrorContext {
  return (
    error !== null &&
    typeof error === 'object' &&
    'error' in error &&
    typeof (error as Record<string, unknown>).error === 'object'
  );
}

/**
 * Extract Better Auth error information
 */
export function extractBetterAuthError(error: unknown): BetterAuthError | null {
  if (isBetterAuthError(error)) {
    return error.error;
  }

  // Handle direct error objects
  if (error && typeof error === 'object' && 'message' in error) {
    const errorObj = error as Record<string, unknown>;
    return {
      message: String(errorObj.message),
      code: typeof errorObj.code === 'string' ? errorObj.code : undefined,
      status: typeof errorObj.status === 'number' ? errorObj.status : undefined,
    };
  }

  return null;
}

/**
 * Get user-friendly error information
 */
export function getBetterAuthErrorInfo(error: unknown): {
  title: string;
  message: string;
  action?: string;
  code?: string;
} {
  const authError = extractBetterAuthError(error);

  if (!authError) {
    return {
      title: 'Authentication Error',
      message: 'An unexpected authentication error occurred.',
      action: 'Please try again.',
    };
  }

  const errorInfo = authError.code
    ? BETTER_AUTH_ERROR_MESSAGES[authError.code]
    : null;

  if (errorInfo) {
    return {
      ...errorInfo,
      code: authError.code,
    };
  }

  // Fallback based on status code
  switch (authError.status) {
    case 400:
      return {
        title: 'Invalid Request',
        message: authError.message || 'The request was not valid.',
        action: 'Please check your information and try again.',
        code: authError.code,
      };
    case 401:
      return {
        title: 'Authentication Failed',
        message: authError.message || 'Authentication failed.',
        action: 'Please check your credentials and try again.',
        code: authError.code,
      };
    case 403:
      return {
        title: 'Access Denied',
        message:
          authError.message ||
          'You do not have permission to perform this action.',
        action: 'Contact support if you believe this is an error.',
        code: authError.code,
      };
    case 429:
      return {
        title: 'Too Many Requests',
        message: authError.message || 'Too many requests. Please slow down.',
        action: 'Wait a moment before trying again.',
        code: authError.code,
      };
    default:
      return {
        title: 'Authentication Error',
        message: authError.message || 'An authentication error occurred.',
        action: 'Please try again.',
        code: authError.code,
      };
  }
}
