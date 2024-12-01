import { HttpException, HttpStatus } from "@nestjs/common";

export class EmailExistsException extends HttpException {
  constructor() {
    super("Email already exists", HttpStatus.CONFLICT);
  }
}

export class EmailSendFailedException extends HttpException {
  constructor() {
    super(
      "Failed to send email. Please check your email is valid.",
      HttpStatus.BAD_REQUEST,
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
export class InvalidVerificationToken extends HttpException {
  constructor() {
    super("Invalid verification token", HttpStatus.BAD_REQUEST);
  }
}

export class UserAlreadyVerified extends HttpException {
  constructor() {
    super("User is already verified", HttpStatus.BAD_REQUEST);
  }
}

export class EmailAlreadyVerified extends HttpException {
  constructor() {
    super("Email is already verified", HttpStatus.BAD_REQUEST);
  }
}

export class VerificationTokenExpired extends HttpException {
  constructor() {
    super("Verification token has expired", HttpStatus.BAD_REQUEST);
  }
}

export class NewVerificationEmailSent extends HttpException {
  constructor() {
    super(
      "Previous token expired. A new verification email has been sent.",
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class VerificationTokenExists extends HttpException {
  constructor() {
    super(
      "Verification token already exists. Please check your inbox for the verification email.",
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ResendVerificationEmailFailed extends HttpException {
  constructor() {
    super(
      "Failed to send new verification email. Please try again later.",
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

export class EmailNotFound extends HttpException {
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

export class FailedToStoreVerificationToken extends HttpException {
  constructor() {
    super(
      "Failed to store verification token",
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

export class RegistrationFailedException extends HttpException {
  constructor(message = "Registration failed") {
    super(message, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

export class EmailVerificationFailed extends HttpException {
  constructor(message = "Email verification failed") {
    super(message, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

// Login error types for internal handling
export enum LoginErrorType {
  INVALID_CREDENTIALS = "INVALID_CREDENTIALS",
  EMAIL_NOT_VERIFIED = "EMAIL_NOT_VERIFIED",
  UNKNOWN_ERROR = "UNKNOWN_ERROR",
}

export class InvalidCredentials extends HttpException {
  constructor() {
    super("Invalid email or password", HttpStatus.UNAUTHORIZED);
  }
}

export class InvalidLoginMethod extends HttpException {
  constructor() {
    super("This account has different login method", HttpStatus.UNAUTHORIZED);
  }
}

export class EmailNotVerified extends HttpException {
  constructor() {
    super(
      "Please verify your email before logging in",
      HttpStatus.UNAUTHORIZED,
    );
  }
}

// Password reset related exceptions
export class InvalidResetToken extends HttpException {
  constructor() {
    super("Invalid or expired reset token", HttpStatus.BAD_REQUEST);
  }
}

export class ResetTokenExpired extends HttpException {
  constructor() {
    super(
      "Reset token has expired. Please request a new one",
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class PasswordResetFailed extends HttpException {
  constructor() {
    super(
      "Failed to reset password. Please try again",
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

export class InvalidSessionToken extends HttpException {
  constructor() {
    super("Invalid session token", HttpStatus.BAD_REQUEST);
  }
}
