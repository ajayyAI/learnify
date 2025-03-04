import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { ApiError, ApiResponse, ErrorCode } from "@learnify/types";
import { Request, Response } from "express";
import { ZodError } from "zod";
import {
  calculateProcessingTime,
  createApiError,
  createResponseMetadata,
  getErrorMessage,
  getErrorStack,
  getRequestId,
  mapHttpStatusToErrorCode,
  shouldExposeErrorDetails,
} from "../utils";

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const requestId = getRequestId(request);
    const processingTime = calculateProcessingTime(request);

    try {
      const { statusCode, errorResponse } = this.processException(
        exception,
        requestId,
      );

      // Create and send the API response
      this.sendErrorResponse(
        response,
        request,
        statusCode,
        errorResponse,
        requestId,
        processingTime,
      );
    } catch (error) {
      // Handle errors that occur during exception processing
      this.handleExceptionProcessingError(error, response, request, requestId);
    }
  }

  /**
   * Processes the exception and returns appropriate status code and error response
   */
  private processException(
    exception: unknown,
    requestId: string,
  ): {
    statusCode: number;
    errorResponse: ApiError;
  } {
    // Default to internal server error
    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorResponse: ApiError = createApiError(
      ErrorCode.INTERNAL_ERROR,
      "Internal server error",
    );

    if (exception instanceof HttpException) {
      // Handle NestJS HTTP exceptions
      statusCode = exception.getStatus();
      errorResponse = this.processHttpException(exception, statusCode);

      // Log with appropriate severity based on status code
      this.logException(
        exception,
        requestId,
        statusCode,
        errorResponse.message,
      );
    } else if (exception instanceof ZodError) {
      // Handle Zod validation errors
      statusCode = HttpStatus.UNPROCESSABLE_ENTITY;
      errorResponse = this.processZodError(exception);

      this.logger.warn(
        `[${requestId}] Validation error: ${JSON.stringify(errorResponse.errors)}`,
      );
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      // Handle known Prisma errors
      const {
        statusCode: prismaStatusCode,
        errorResponse: prismaErrorResponse,
      } = this.processPrismaError(exception);

      statusCode = prismaStatusCode;
      errorResponse = prismaErrorResponse;

      this.logException(
        exception,
        requestId,
        statusCode,
        errorResponse.message,
      );
    } else if (exception instanceof Prisma.PrismaClientValidationError) {
      // Handle Prisma validation errors
      statusCode = HttpStatus.BAD_REQUEST;
      errorResponse = createApiError(
        ErrorCode.INVALID_REQUEST,
        "Invalid database query",
        shouldExposeErrorDetails() ? exception.message : undefined,
      );

      this.logger.warn(
        `[${requestId}] Prisma validation error: ${exception.message}`,
      );
    } else if (exception instanceof Error) {
      // Handle generic Error objects
      this.logger.error(
        `[${requestId}] Unhandled exception: ${exception.message}`,
        exception.stack,
      );

      errorResponse = createApiError(
        ErrorCode.INTERNAL_ERROR,
        shouldExposeErrorDetails()
          ? exception.message
          : "An internal server error occurred",
      );
    } else {
      // Handle unknown exception types
      this.logger.error(`[${requestId}] Unknown exception type`, exception);
    }

    return { statusCode, errorResponse };
  }

  /**
   * Processes HTTP exceptions from NestJS
   */
  private processHttpException(
    exception: HttpException,
    statusCode: number,
  ): ApiError {
    const exceptionResponse = exception.getResponse();
    const errorCode = mapHttpStatusToErrorCode(statusCode);

    if (typeof exceptionResponse === "object" && exceptionResponse !== null) {
      // biome-ignore lint/suspicious/noExplicitAny: <explanation>
      const errorObj = exceptionResponse as Record<string, any>;
      return createApiError(
        errorCode,
        errorObj.message || exception.message,
        errorObj.error,
      );
    }

    return createApiError(
      errorCode,
      typeof exceptionResponse === "string"
        ? exceptionResponse
        : exception.message,
    );
  }

  /**
   * Processes Zod validation errors
   */
  private processZodError(exception: ZodError): ApiError {
    const validationErrors = exception.errors.map((error) => ({
      field: error.path.join("."),
      message: error.message,
      code: "invalid_field",
    }));

    return createApiError(
      ErrorCode.VALIDATION_ERROR,
      "Validation failed",
      "One or more fields failed validation",
      validationErrors,
    );
  }

  /**
   * Processes Prisma database errors
   */
  private processPrismaError(exception: Prisma.PrismaClientKnownRequestError): {
    statusCode: number;
    errorResponse: ApiError;
  } {
    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = "Database error";
    let errorCode = ErrorCode.INTERNAL_ERROR;
    let details: string | undefined;

    // Handle specific Prisma error codes
    switch (exception.code) {
      // Unique constraint violations
      case "P2002": {
        statusCode = HttpStatus.CONFLICT;
        errorCode = ErrorCode.CONFLICT;

        const target = exception.meta?.target as string[] | undefined;
        const field = target ? target.join(", ") : "field";
        message = `A record with this ${field} already exists`;
        break;
      }
      // Foreign key constraint violations
      case "P2003": {
        statusCode = HttpStatus.BAD_REQUEST;
        errorCode = ErrorCode.INVALID_REQUEST;
        message = "Related record not found";
        break;
      }

      // Record not found
      case "P2001":
      case "P2018":
      case "P2025": {
        statusCode = HttpStatus.NOT_FOUND;
        errorCode = ErrorCode.NOT_FOUND;
        message = "Record not found";
        break;
      }
      // Required field constraint violations
      case "P2011": {
        statusCode = HttpStatus.BAD_REQUEST;
        errorCode = ErrorCode.INVALID_REQUEST;
        message = "Required field missing";
        break;
      }

      // Default case for other Prisma errors
      default:
        if (shouldExposeErrorDetails()) {
          details = `${exception.code}: ${exception.message}`;
        }
    }

    return {
      statusCode,
      errorResponse: createApiError(errorCode, message, details),
    };
  }

  /**
   * Logs exceptions with appropriate severity based on status code
   */
  private logException(
    exception: unknown,
    requestId: string,
    statusCode: number,
    message: string,
  ): void {
    if (statusCode >= 500) {
      this.logger.error(
        `[${requestId}] Server error: ${message}`,
        getErrorStack(exception),
      );
    } else if (statusCode >= 400) {
      this.logger.warn(`[${requestId}] Client error: ${message}`);
    }
  }

  /**
   * Sends the error response to the client
   */
  private sendErrorResponse(
    response: Response,
    request: Request,
    statusCode: number,
    errorResponse: ApiError,
    requestId: string,
    processingTime?: number,
  ): void {
    // Create metadata for the response
    const meta = createResponseMetadata(
      request,
      statusCode,
      requestId,
      processingTime,
    );

    // Format the response according to our API standard
    const apiResponse: ApiResponse<null> = {
      success: false,
      error: errorResponse,
      meta,
    };

    // Send the response
    response.status(statusCode).json(apiResponse);
  }

  /**
   * Handles errors that occur during exception processing
   */
  private handleExceptionProcessingError(
    error: unknown,
    response: Response,
    request: Request,
    requestId: string,
  ): void {
    // Log the error
    this.logger.error(
      `[${requestId}] Error in exception filter: ${getErrorMessage(error)}`,
      getErrorStack(error),
    );

    // Create a fallback error response
    const fallbackError = createApiError(
      ErrorCode.INTERNAL_ERROR,
      "Internal server error",
    );

    // Create metadata for the response
    const meta = createResponseMetadata(
      request,
      HttpStatus.INTERNAL_SERVER_ERROR,
      requestId,
    );

    // Send a basic error response
    try {
      response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        success: false,
        error: fallbackError,
        meta,
      });
    } catch (sendError) {
      // Last resort if we can't even send the response
      this.logger.error(
        `[${requestId}] Failed to send error response: ${getErrorMessage(sendError)}`,
      );
    }
  }
}
