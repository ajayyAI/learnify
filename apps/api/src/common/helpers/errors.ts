export interface ErrorResponse {
  message: string;
  error: string;
  statusCode: number;
  timestamp: string;
}

export enum AuthErrorType {
  InvalidCredentials = 'Invalid email or password',
  EmailNotVerified = 'Email not verified',
  TokenExpired = 'Token has expired',
  TokenInvalid = 'Invalid token',
  SessionExpired = 'Session has expired',
  UnauthorizedAccess = 'Unauthorized access',
  TwoFactorRequired = 'Two factor authentication required',
  TwoFactorInvalid = 'Invalid two factor code',
}

export enum RegistrationErrorType {
  EmailExists = 'Email already exists',
  InvalidFields = 'Invalid input fields',
  IpValidation = 'IP validation failed',
  AccountLimit = 'Account limit reached for this IP',
  WeakPassword = 'Password does not meet security requirements',
}

export enum UserErrorType {
  NotFound = 'User not found',
  AlreadyExists = 'User already exists',
  InvalidUpdate = 'Invalid update data',
  PasswordMismatch = 'Passwords do not match',
  InvalidOldPassword = 'Current password is incorrect',
  EmailVerificationFailed = 'Email verification failed',
}
