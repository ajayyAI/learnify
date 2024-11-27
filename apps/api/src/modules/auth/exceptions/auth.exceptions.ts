import { HttpException, HttpStatus } from "@nestjs/common";

export class IpValidationException extends HttpException {
  constructor() {
    super("IP validation failed", HttpStatus.UNAUTHORIZED);
  }
}

export class AccountLimitException extends HttpException {
  constructor() {
    super("Account limit reached for this IP", HttpStatus.UNAUTHORIZED);
  }
}

export class EmailExistsException extends HttpException {
  constructor() {
    super("Email already exists", HttpStatus.CONFLICT);
  }
}

export class EmailSendFailedException extends HttpException {
  constructor() {
    super(
      "Failed to send verification email",
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

export class EmailVerificationFailedException extends HttpException {
  constructor() {
    super(
      "Failed to verify email address. Please check if the email is valid.",
      HttpStatus.BAD_REQUEST,
    );
  }
}

// Verification specific exceptions
export class InvalidVerificationTokenException extends HttpException {
  constructor() {
    super("Invalid verification token", HttpStatus.BAD_REQUEST);
  }
}

export class EmailAlreadyVerifiedException extends HttpException {
  constructor() {
    super("Email is already verified", HttpStatus.BAD_REQUEST);
  }
}

export class VerificationTokenExpiredException extends HttpException {
  constructor() {
    super("Verification token has expired", HttpStatus.BAD_REQUEST);
  }
}

export class NewVerificationEmailSentException extends HttpException {
  constructor() {
    super(
      "Previous token expired. A new verification email has been sent.",
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ResendVerificationEmailFailedException extends HttpException {
  constructor() {
    super(
      "Failed to send new verification email. Please try again later.",
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

export class EmailNotFoundException extends HttpException {
  constructor() {
    super("Email address not found", HttpStatus.NOT_FOUND);
  }
}

// Error types for internal handling
export enum VerificationErrorType {
  INVALID_TOKEN = "INVALID_TOKEN",
  EMAIL_ALREADY_VERIFIED = "EMAIL_ALREADY_VERIFIED",
  TOKEN_EXPIRED = "TOKEN_EXPIRED",
  RESEND_EMAIL_FAILED = "RESEND_EMAIL_FAILED",
  TOKEN_EXPIRED_SEND_NEW_MAIL = "TOKEN_EXPIRED_SEND_NEW_MAIL",
  EMAIL_NOT_FOUND = "EMAIL_NOT_FOUND",
  UNKNOWN_ERROR = "UNKNOWN_ERROR",
}

export class InvalidCredentialsException extends HttpException {
  constructor() {
    super("Invalid email or password", HttpStatus.UNAUTHORIZED);
  }
}

export class EmailNotVerifiedException extends HttpException {
  constructor() {
    super(
      "Please verify your email before logging in. Check your inbox for the verification email.",
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class EmailNotVerifiedResendVerificationEmailFailed extends HttpException {
  constructor() {
    super(
      "Email Not Verified. Failed to send new verification email. Please try again later.",
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

export class TwoFactorRequiredException extends HttpException {
  constructor() {
    super("Two factor authentication code required", HttpStatus.UNAUTHORIZED);
  }
}

export class InvalidTwoFactorCodeException extends HttpException {
  constructor() {
    super("Invalid two factor authentication code", HttpStatus.UNAUTHORIZED);
  }
}

export class TwoFactorTokenExpiredException extends HttpException {
  constructor() {
    super(
      "Two factor authentication code has expired",
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class TwoFactorCodeSendFailedException extends HttpException {
  constructor() {
    super(
      "Failed to send two-factor authentication code. Please try again later.",
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

// Login error types for internal handling
export enum LoginErrorType {
  INVALID_CREDENTIALS = "INVALID_CREDENTIALS",
  EMAIL_NOT_VERIFIED = "EMAIL_NOT_VERIFIED",
  TWO_FACTOR_REQUIRED = "TWO_FACTOR_REQUIRED",
  INVALID_TWO_FACTOR_CODE = "INVALID_TWO_FACTOR_CODE",
  TWO_FACTOR_TOKEN_EXPIRED = "TWO_FACTOR_TOKEN_EXPIRED",
  UNKNOWN_ERROR = "UNKNOWN_ERROR",
}
