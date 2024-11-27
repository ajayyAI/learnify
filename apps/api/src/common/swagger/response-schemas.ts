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
  },
};
