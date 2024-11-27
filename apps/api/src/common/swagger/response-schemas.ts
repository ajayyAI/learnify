import { HttpStatus } from "@nestjs/common";
import { ErrorCode } from "../interfaces/api-response.interface";

const baseMetaSchema = {
  type: "object",
  properties: {
    timestamp: { type: "string", example: new Date().toISOString() },
    requestId: { type: "string", example: "uuid-v4" },
    method: { type: "string", example: "POST" },
    processingTime: { type: "number", example: 123 },
  },
};

const baseErrorSchema = {
  type: "object",
  properties: {
    success: { type: "boolean", example: false },
    error: {
      type: "object",
      properties: {
        code: { type: "string" },
        message: { type: "string" },
        details: { type: "string" },
      },
    },
    meta: baseMetaSchema,
  },
};

export const ApiResponseSchemas = {
  Auth: {
    Register: {
      Success: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          data: {
            type: "object",
            properties: {
              message: {
                type: "string",
                example:
                  "Registration successful. Please check your email for verification.",
              },
            },
          },
          meta: {
            ...baseMetaSchema,
            properties: {
              ...baseMetaSchema.properties,
              path: { type: "string", example: "/api/v1/auth/register" },
              statusCode: { type: "number", example: HttpStatus.CREATED },
            },
          },
        },
      },
      IpValidationError: {
        ...baseErrorSchema,
        properties: {
          ...baseErrorSchema.properties,
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: ErrorCode.UNAUTHORIZED },
              message: {
                type: "string",
                example: "Account limit reached for this IP",
              },
              details: {
                type: "string",
                example:
                  "Maximum number of accounts reached from this IP address",
              },
            },
          },
          meta: {
            ...baseMetaSchema,
            properties: {
              ...baseMetaSchema.properties,
              path: { type: "string", example: "/api/v1/auth/register" },
              statusCode: { type: "number", example: HttpStatus.UNAUTHORIZED },
            },
          },
        },
      },
      EmailExistsError: {
        ...baseErrorSchema,
        properties: {
          ...baseErrorSchema.properties,
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: ErrorCode.DUPLICATE_ENTRY },
              message: { type: "string", example: "Email already exists" },
              details: {
                type: "string",
                example: "The provided email address is already registered",
              },
            },
          },
          meta: {
            ...baseMetaSchema,
            properties: {
              ...baseMetaSchema.properties,
              path: { type: "string", example: "/api/v1/auth/register" },
              statusCode: { type: "number", example: HttpStatus.CONFLICT },
            },
          },
        },
      },
      EmailSendError: {
        ...baseErrorSchema,
        properties: {
          ...baseErrorSchema.properties,
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: ErrorCode.INTERNAL_ERROR },
              message: {
                type: "string",
                example: "Failed to send verification email",
              },
              details: {
                type: "string",
                example: "Email service is temporarily unavailable",
              },
            },
          },
          meta: {
            ...baseMetaSchema,
            properties: {
              ...baseMetaSchema.properties,
              path: { type: "string", example: "/api/v1/auth/register" },
              statusCode: {
                type: "number",
                example: HttpStatus.INTERNAL_SERVER_ERROR,
              },
            },
          },
        },
      },
    },
    VerifyEmail: {
      Success: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          data: {
            type: "object",
            properties: {
              message: {
                type: "string",
                example: "Email verified successfully",
              },
            },
          },
          meta: {
            ...baseMetaSchema,
            properties: {
              ...baseMetaSchema.properties,
              path: { type: "string", example: "/api/v1/auth/verify-email" },
              statusCode: { type: "number", example: HttpStatus.OK },
            },
          },
        },
      },
      ValidationError: {
        ...baseErrorSchema,
        properties: {
          ...baseErrorSchema.properties,
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: ErrorCode.VALIDATION_ERROR },
              message: {
                type: "string",
                example: "Invalid verification token",
              },
              details: {
                type: "string",
                example: "The verification token is invalid or has expired",
              },
            },
          },
          meta: {
            ...baseMetaSchema,
            properties: {
              ...baseMetaSchema.properties,
              path: { type: "string", example: "/api/v1/auth/verify-email" },
              statusCode: { type: "number", example: HttpStatus.BAD_REQUEST },
            },
          },
        },
      },
      NotFoundError: {
        ...baseErrorSchema,
        properties: {
          ...baseErrorSchema.properties,
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: ErrorCode.RESOURCE_NOT_FOUND },
              message: { type: "string", example: "Email address not found" },
              details: {
                type: "string",
                example:
                  "The provided email address is not registered in our system",
              },
            },
          },
          meta: {
            ...baseMetaSchema,
            properties: {
              ...baseMetaSchema.properties,
              path: { type: "string", example: "/api/v1/auth/verify-email" },
              statusCode: { type: "number", example: HttpStatus.NOT_FOUND },
            },
          },
        },
      },
      EmailSendError: {
        ...baseErrorSchema,
        properties: {
          ...baseErrorSchema.properties,
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: ErrorCode.INTERNAL_ERROR },
              message: {
                type: "string",
                example: "Failed to send new verification email",
              },
              details: {
                type: "string",
                example: "Email service is temporarily unavailable",
              },
            },
          },
          meta: {
            ...baseMetaSchema,
            properties: {
              ...baseMetaSchema.properties,
              path: { type: "string", example: "/api/v1/auth/verify-email" },
              statusCode: {
                type: "number",
                example: HttpStatus.INTERNAL_SERVER_ERROR,
              },
            },
          },
        },
      },
    },
    Login: {
      Success: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          data: {
            type: "object",
            properties: {
              user: {
                type: "object",
                properties: {
                  id: { type: "string", example: "uuid-v4" },
                  email: { type: "string", example: "user@example.com" },
                  firstName: { type: "string", example: "John" },
                  lastName: { type: "string", example: "Doe" },
                  emailVerified: { type: "boolean", example: true },
                  role: { type: "string", example: "user" },
                  image: { type: "string", example: "https://example.com/image.jpg" },
                  isOauth: { type: "boolean", example: false },
                  isTwoFactorEnabled: { type: "boolean", example: false },
                },
              },
            },
          },
          meta: baseMetaSchema,
        },
      },
      TwoFactorRequired: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          data: {
            type: "object",
            properties: {
              twoFactor: { type: "boolean", example: true },
              message: {
                type: "string",
                example: "Two-factor authentication code has been sent to your email",
              },
            },
          },
          meta: baseMetaSchema,
        },
      },
      InvalidTwoFactorCode: {
        ...baseErrorSchema,
        properties: {
          ...baseErrorSchema.properties,
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: ErrorCode.UNAUTHORIZED },
              message: { type: "string", example: "Invalid two-factor code" },
              details: {
                type: "string",
                example: "The provided two-factor authentication code is invalid or expired",
              },
            },
          },
          meta: {
            ...baseMetaSchema,
            properties: {
              ...baseMetaSchema.properties,
              path: { type: "string", example: "/api/v1/auth/login" },
              statusCode: { type: "number", example: HttpStatus.UNAUTHORIZED },
            },
          },
        },
      },
      InvalidCredentials: {
        ...baseErrorSchema,
        properties: {
          ...baseErrorSchema.properties,
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: ErrorCode.UNAUTHORIZED },
              message: { type: "string", example: "Invalid credentials" },
              details: {
                type: "string",
                example: "The provided email or password is incorrect",
              },
            },
          },
          meta: {
            ...baseMetaSchema,
            properties: {
              ...baseMetaSchema.properties,
              path: { type: "string", example: "/api/v1/auth/login" },
              statusCode: { type: "number", example: HttpStatus.UNAUTHORIZED },
            },
          },
        },
      },
      EmailNotVerified: {
        ...baseErrorSchema,
        properties: {
          ...baseErrorSchema.properties,
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: ErrorCode.UNAUTHORIZED },
              message: { type: "string", example: "Email not verified" },
              details: {
                type: "string",
                example: "Please verify your email before logging in",
              },
            },
          },
          meta: {
            ...baseMetaSchema,
            properties: {
              ...baseMetaSchema.properties,
              path: { type: "string", example: "/api/v1/auth/login" },
              statusCode: { type: "number", example: HttpStatus.UNAUTHORIZED },
            },
          },
        },
      },
    },
  },
};
