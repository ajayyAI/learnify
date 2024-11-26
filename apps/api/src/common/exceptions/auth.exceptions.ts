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
