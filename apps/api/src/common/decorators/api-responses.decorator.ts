import { applyDecorators } from "@nestjs/common";
import { ApiResponse } from "@nestjs/swagger";
import { ApiResponseSchemas } from "../swagger/response-schemas";

export const ApiRegisterResponses = () => {
  return applyDecorators(
    ApiResponse({
      status: 201,
      description: "User successfully registered",
      schema: ApiResponseSchemas.Auth.Register.Success,
    }),
    ApiResponse({
      status: 401,
      description: "IP validation failed or account limit reached",
      schema: ApiResponseSchemas.Auth.Register.IpValidationError,
    }),
    ApiResponse({
      status: 409,
      description: "Email already exists",
      schema: ApiResponseSchemas.Auth.Register.EmailExistsError,
    }),
    ApiResponse({
      status: 500,
      description: "Failed to send verification email",
      schema: ApiResponseSchemas.Auth.Register.EmailSendError,
    }),
  );
};

export const ApiVerifyEmailResponses = () => {
  return applyDecorators(
    ApiResponse({
      status: 200,
      description: "Email successfully verified",
      schema: ApiResponseSchemas.Auth.VerifyEmail.Success,
    }),
    ApiResponse({
      status: 400,
      description: "Invalid token, already verified, or expired token",
      schema: ApiResponseSchemas.Auth.VerifyEmail.ValidationError,
    }),
    ApiResponse({
      status: 404,
      description: "Email not found",
      schema: ApiResponseSchemas.Auth.VerifyEmail.NotFoundError,
    }),
    ApiResponse({
      status: 500,
      description: "Failed to send new verification email",
      schema: ApiResponseSchemas.Auth.VerifyEmail.EmailSendError,
    }),
  );
};

export const ApiLoginResponses = () => {
  return applyDecorators(
    ApiResponse({
      status: 200,
      description: "User successfully logged in",
      schema: ApiResponseSchemas.Auth.Login.Success,
    }),
    ApiResponse({
      status: 202,
      description: "Two-factor authentication required - code sent to email",
      schema: ApiResponseSchemas.Auth.Login.TwoFactorRequired,
    }),
    ApiResponse({
      status: 401,
      description: "Invalid credentials provided",
      schema: ApiResponseSchemas.Auth.Login.InvalidCredentials,
    }),
    ApiResponse({
      status: 401,
      description: "Invalid or expired two-factor code",
      schema: ApiResponseSchemas.Auth.Login.InvalidTwoFactorCode,
    }),
    ApiResponse({
      status: 401,
      description: "Email not verified",
      schema: ApiResponseSchemas.Auth.Login.EmailNotVerified,
    }),
  );
};
