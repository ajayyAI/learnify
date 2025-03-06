import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Inject,
  Logger,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { ApiResponse, ErrorCode, ValidationError } from "@learnify/types";
import { Request, Response } from "express";

import { AppConfigService } from "../config/config.service";
import { createApiError } from "../utils/error.utils";
import {
  calculateProcessingTime,
  createResponseMetadata,
  setupRequestTracking,
} from "../utils/request.utils";

type PrismaError =
  | Prisma.PrismaClientKnownRequestError
  | Prisma.PrismaClientUnknownRequestError
  | Prisma.PrismaClientRustPanicError
  | Prisma.PrismaClientInitializationError
  | Prisma.PrismaClientValidationError;

@Catch(
  Prisma.PrismaClientKnownRequestError,
  Prisma.PrismaClientUnknownRequestError,
  Prisma.PrismaClientRustPanicError,
  Prisma.PrismaClientInitializationError,
  Prisma.PrismaClientValidationError,
)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  constructor(
    @Inject(AppConfigService) private readonly configService: AppConfigService,
  ) {}

  catch(exception: PrismaError, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const requestId = setupRequestTracking(request, response);
    const apiVersion = this.configService.get("API_VERSION", "1.0.0");
    const isProduction =
      this.configService.get("NODE_ENV", "development") === "production";

    try {
      const { statusCode, errorCode, message, details, validationErrors } =
        this.processPrismaError(exception, isProduction);

      const apiError = createApiError(
        errorCode,
        message,
        details,
        validationErrors,
      );

      if (!isProduction && exception.stack) {
        apiError.stack = exception.stack;
      }

      const processingTime = calculateProcessingTime(request);
      const meta = createResponseMetadata(
        request,
        statusCode,
        requestId,
        processingTime,
        apiVersion,
      );

      const errorResponse: ApiResponse<null> = {
        success: false,
        data: null,
        error: apiError,
        meta,
      };

      this.logDatabaseError(requestId, errorResponse, request, exception);

      response.status(statusCode).json(errorResponse);
    } catch (error) {
      this.logger.error(
        `[${requestId}] Error in PrismaExceptionFilter: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        error instanceof Error ? error.stack : undefined,
      );

      const fallbackError = createApiError(
        ErrorCode.INTERNAL_ERROR,
        "Internal server error",
      );

      const processingTime = calculateProcessingTime(request);
      const meta = createResponseMetadata(
        request,
        HttpStatus.INTERNAL_SERVER_ERROR,
        requestId,
        processingTime,
        apiVersion,
      );

      response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        success: false,
        data: null,
        error: fallbackError,
        meta,
      });
    }
  }

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  private processPrismaError(
    exception: PrismaError,
    isProduction: boolean,
  ): {
    statusCode: number;
    errorCode: ErrorCode;
    message: string;
    details?: string;
    validationErrors?: ValidationError[];
  } {
    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorCode = ErrorCode.INTERNAL_ERROR;
    let message = "Database error";
    let details: string | undefined;
    let validationErrors: ValidationError[] | undefined;

    // Handle validation errors
    if (exception instanceof Prisma.PrismaClientValidationError) {
      statusCode = HttpStatus.BAD_REQUEST;
      errorCode = ErrorCode.VALIDATION_ERROR;
      message = "Invalid database query";

      if (!isProduction) {
        details = exception.message;
      }

      return { statusCode, errorCode, message, details };
    }

    // Handle initialization errors
    if (exception instanceof Prisma.PrismaClientInitializationError) {
      statusCode = HttpStatus.SERVICE_UNAVAILABLE;
      errorCode = ErrorCode.SERVICE_UNAVAILABLE;
      message = "Database service unavailable";

      if (!isProduction) {
        details = `Error code: ${exception.errorCode}, Message: ${exception.message}`;
      }

      return { statusCode, errorCode, message, details };
    }

    // Handle Rust panic errors
    if (exception instanceof Prisma.PrismaClientRustPanicError) {
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      errorCode = ErrorCode.INTERNAL_ERROR;
      message = "Critical database error";

      if (!isProduction) {
        details = exception.message;
      }

      return { statusCode, errorCode, message, details };
    }

    // Handle unknown request errors
    if (exception instanceof Prisma.PrismaClientUnknownRequestError) {
      statusCode = HttpStatus.BAD_REQUEST;
      errorCode = ErrorCode.INVALID_REQUEST;
      message = "Invalid database request";

      if (!isProduction) {
        details = exception.message;
      }

      return { statusCode, errorCode, message, details };
    }

    // Handle known request errors
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      switch (exception.code) {
        case "P2000": {
          // Value too long for column
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          const target = exception.meta?.target as string | undefined;
          message = target
            ? `Value too long for field '${target}'`
            : "Value too long for field";

          if (target) {
            validationErrors = [
              {
                field: String(target),
                message: "Value exceeds maximum length",
                code: "value_too_long",
              },
            ];
          }
          break;
        }
        case "P2002": {
          // Unique constraint violation
          statusCode = HttpStatus.CONFLICT;
          errorCode = ErrorCode.CONFLICT;
          const target = exception.meta?.target as string[] | undefined;
          const field = target ? target.join(", ") : "field";
          message = `A record with this ${field} already exists`;

          if (target) {
            validationErrors = target.map((field) => ({
              field,
              message: "Value must be unique",
              code: "unique_constraint",
            }));
          }
          break;
        }
        case "P2003": {
          // Foreign key constraint violation
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.INVALID_REQUEST;
          const field = exception.meta?.field_name as string | undefined;
          message = field
            ? `Related record not found for field '${field}'`
            : "Related record not found";

          if (field) {
            validationErrors = [
              {
                field: String(field),
                message: "Related record not found",
                code: "foreign_key_constraint",
              },
            ];
          }
          break;
        }
        case "P2004": {
          // Constraint violation
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          message = "Database constraint violation";
          break;
        }
        case "P2005": {
          // Invalid value for field
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          const field = exception.meta?.field_name as string | undefined;
          message = field
            ? `Invalid value for field '${field}'`
            : "Invalid value for field";

          if (field) {
            validationErrors = [
              {
                field: String(field),
                message: "Invalid value",
                code: "invalid_value",
              },
            ];
          }
          break;
        }
        case "P2006": {
          // Invalid value for field (not in enum)
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          const field = exception.meta?.field_name as string | undefined;
          message = field
            ? `Invalid value for field '${field}'`
            : "Invalid value for field";

          if (field) {
            validationErrors = [
              {
                field: String(field),
                message: "Invalid value",
                code: "invalid_enum_value",
              },
            ];
          }
          break;
        }
        case "P2007": {
          // Validation error
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          message = "Data validation error";
          break;
        }
        case "P2008": {
          // Query error
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.INVALID_REQUEST;
          message = "Invalid query";
          break;
        }
        case "P2009": {
          // Query validation error
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          message = "Query validation error";
          break;
        }
        case "P2010": {
          // Raw query error
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.INVALID_REQUEST;
          message = "Raw query error";
          break;
        }
        case "P2011": {
          // Null constraint violation
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          const field = exception.meta?.constraint as string | undefined;
          message = field
            ? `Required field '${field}' is missing`
            : "Required field missing";

          if (field) {
            validationErrors = [
              {
                field: String(field),
                message: "Field cannot be null",
                code: "required_field",
              },
            ];
          }
          break;
        }
        case "P2012": {
          // Missing required value
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          const field = exception.meta?.path as string | undefined;
          message = field
            ? `Required field '${field}' is missing`
            : "Required field missing";

          if (field) {
            validationErrors = [
              {
                field: String(field),
                message: "Field is required",
                code: "required_field",
              },
            ];
          }
          break;
        }
        case "P2013": {
          // Missing required argument
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          const field = exception.meta?.argument_name as string | undefined;
          message = field
            ? `Required argument '${field}' is missing`
            : "Required argument missing";
          break;
        }
        case "P2014": {
          // Relation violation (invalid combination)
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          message = "Invalid relation between fields";
          break;
        }
        case "P2015": {
          // Related record not found
          statusCode = HttpStatus.NOT_FOUND;
          errorCode = ErrorCode.NOT_FOUND;
          const field = exception.meta?.field_name as string | undefined;
          message = field
            ? `Related record not found for '${field}'`
            : "Related record not found";
          break;
        }
        case "P2016": {
          // Query interpretation error
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.INVALID_REQUEST;
          message = "Query interpretation error";
          break;
        }
        case "P2017": {
          // Relation violation (records not connected)
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          message = "Records are not connected";
          break;
        }
        case "P2018": {
          // Required connected record not found
          statusCode = HttpStatus.NOT_FOUND;
          errorCode = ErrorCode.NOT_FOUND;
          message = "Required connected record not found";
          break;
        }
        case "P2019": {
          // Input error
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          message = "Input error";
          break;
        }
        case "P2020": {
          // Value out of range
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          message = "Value out of range";
          break;
        }
        case "P2021": {
          // Table does not exist
          statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
          errorCode = ErrorCode.INTERNAL_ERROR;
          message = "Database schema error";
          break;
        }
        case "P2022": {
          // Column does not exist
          statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
          errorCode = ErrorCode.INTERNAL_ERROR;
          message = "Database schema error";
          break;
        }
        case "P2023": {
          // Inconsistent column data
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          message = "Inconsistent data type";
          break;
        }
        case "P2024": {
          // Connection error
          statusCode = HttpStatus.SERVICE_UNAVAILABLE;
          errorCode = ErrorCode.SERVICE_UNAVAILABLE;
          message = "Database connection error";
          break;
        }
        case "P2025": {
          // Record not found
          statusCode = HttpStatus.NOT_FOUND;
          errorCode = ErrorCode.NOT_FOUND;
          message = "Record not found";
          break;
        }
        case "P2026": {
          // Unsupported feature
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.INVALID_REQUEST;
          message = "Unsupported database feature";
          break;
        }
        case "P2027": {
          // Multiple errors
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          message = "Multiple database errors";
          break;
        }
        case "P2028": {
          // Transaction API error
          statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
          errorCode = ErrorCode.INTERNAL_ERROR;
          message = "Transaction error";
          break;
        }
        case "P2030": {
          // Full-text search error
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.INVALID_REQUEST;
          message = "Full-text search error";
          break;
        }
        case "P2033": {
          // Number out of range
          statusCode = HttpStatus.BAD_REQUEST;
          errorCode = ErrorCode.VALIDATION_ERROR;
          message = "Number out of range";
          break;
        }
        default:
          if (!isProduction) {
            details = `${exception.code}: ${exception.message}`;
          }
      }
    }

    return { statusCode, errorCode, message, details, validationErrors };
  }

  private logDatabaseError(
    requestId: string,
    errorResponse: ApiResponse<null>,
    request: Request,
    exception: PrismaError,
  ): void {
    const isDevelopment = this.configService.get("NODE_ENV") === "development";

    if (isDevelopment) {
      this.logger.debug(
        `[${requestId}] Database error details: ${JSON.stringify(
          errorResponse.error,
        )}`,
      );

      if (exception instanceof Prisma.PrismaClientKnownRequestError) {
        this.logger.debug(
          `[${requestId}] Prisma error code: ${exception.code}, Meta: ${JSON.stringify(
            exception.meta,
          )}`,
        );
      }
    }

    this.logger.error(
      `[${requestId}] Database error for ${request.method} ${request.url}: ${
        exception.message
      }`,
      exception.stack,
    );
  }
}
