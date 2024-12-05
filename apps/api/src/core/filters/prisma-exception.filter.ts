import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import {
  PrismaClientInitializationError,
  PrismaClientKnownRequestError,
  PrismaClientRustPanicError,
  PrismaClientValidationError,
} from "@prisma/client/runtime/library";
import { v4 as uuidv4 } from "uuid";
import {
  ApiResponse,
  ErrorCode,
} from "../../shared/interfaces/api-response.interface";

type PrismaError =
  | PrismaClientKnownRequestError
  | PrismaClientValidationError
  | PrismaClientInitializationError
  | PrismaClientRustPanicError;

interface ErrorDetail {
  status: HttpStatus;
  code: ErrorCode;
  message: string;
  details?: string;
}

@Catch(
  PrismaClientKnownRequestError,
  PrismaClientValidationError,
  PrismaClientInitializationError,
  PrismaClientRustPanicError,
)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: PrismaError, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();
    const request = ctx.getRequest();
    const response = ctx.getResponse();
    const requestStartTime = Date.now();
    const requestId = (request.headers["x-request-id"] as string) || uuidv4();

    const errorDetails = this.handlePrismaError(exception);
    const processingTime = Date.now() - requestStartTime;

    const responseBody: ApiResponse<null> = {
      success: false,
      error: {
        code: errorDetails.code,
        message: errorDetails.message,
        details: errorDetails.details,
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId,
        path: httpAdapter.getRequestUrl(request),
        method: request.method,
        statusCode: errorDetails.status,
        processingTime,
      },
    };

    // Log the error with context
    this.logger.error({
      exception: exception instanceof Error ? exception.stack : exception,
      ...responseBody,
      requestMethod: request.method,
      requestBody: request.body,
    });

    response.status(errorDetails.status).json(responseBody);
  }

  private handlePrismaError(error: PrismaError): ErrorDetail {
    try {
      if (error instanceof PrismaClientKnownRequestError) {
        return this.handleKnownRequestError(error);
      }

      if (error instanceof PrismaClientValidationError) {
        return {
          status: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
          message: "The provided data is invalid",
          details: error.message,
        };
      }

      if (error instanceof PrismaClientInitializationError) {
        return {
          status: HttpStatus.SERVICE_UNAVAILABLE,
          code: ErrorCode.SERVICE_UNAVAILABLE,
          message: "The service is temporarily unavailable",
          details: "Database connection error",
        };
      }

      if (error instanceof PrismaClientRustPanicError) {
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          code: ErrorCode.INTERNAL_ERROR,
          message: "An unexpected error occurred",
          details: "A critical database error occurred",
        };
      }

      // Since we've handled all known Prisma error types above,
      // this is our fallback for any other errors
      return {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        code: ErrorCode.DATABASE_ERROR,
        message: "An unexpected database error occurred",
        details: "Unknown database error",
      };
    } catch (unexpectedError) {
      // Handle any unexpected errors during error processing
      return {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        code: ErrorCode.INTERNAL_ERROR,
        message:
          "An unexpected error occurred while processing the database error",
        details:
          unexpectedError instanceof Error
            ? unexpectedError.message
            : "Unknown error",
      };
    }
  }

  private handleKnownRequestError(
    error: PrismaClientKnownRequestError,
  ): ErrorDetail {
    const target = error.meta?.target as string[] | undefined;
    const targetField = target ? target.join(", ") : "field";

    switch (error.code) {
      case "P2002": {
        return {
          status: HttpStatus.CONFLICT,
          code: ErrorCode.DUPLICATE_ENTRY,
          message: "A record with this value already exists",
          details: `The ${targetField} must be unique`,
        };
      }
      case "P2025": {
        return {
          status: HttpStatus.NOT_FOUND,
          code: ErrorCode.RESOURCE_NOT_FOUND,
          message: "The requested resource was not found",
          details: error.meta?.cause as string,
        };
      }
      case "P2003": {
        return {
          status: HttpStatus.CONFLICT,
          code: ErrorCode.BUSINESS_ERROR,
          message: "This operation would violate database constraints",
          details: `Foreign key constraint failed on ${targetField}`,
        };
      }
      case "P2014": {
        return {
          status: HttpStatus.CONFLICT,
          code: ErrorCode.BUSINESS_ERROR,
          message: "This operation would violate required relations",
          details: error.meta?.cause as string,
        };
      }
      case "P2021": {
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          code: ErrorCode.INTERNAL_ERROR,
          message: "An unexpected error occurred",
          details:
            process.env.NODE_ENV === "production"
              ? "Database schema error"
              : `Table ${error.meta?.table} does not exist`,
        };
      }
      default:
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          code: ErrorCode.DATABASE_ERROR,
          message: "An unexpected database error occurred",
          details:
            process.env.NODE_ENV === "production"
              ? "Database operation failed"
              : error.message,
        };
    }
  }
}
