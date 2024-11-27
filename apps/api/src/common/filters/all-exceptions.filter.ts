import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ExceptionFilter,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { Request, Response } from "express";
import { ZodValidationException } from "nestjs-zod";
import { v4 as uuidv4 } from "uuid";
import { ZodError } from "zod";
import {
  ApiResponse,
  ErrorCode,
  ValidationError,
} from "../interfaces/api-response.interface";

interface HttpExceptionResponse {
  message: string | string[];
  error?: string;
  statusCode?: number;
  code?: string;
  errors?: ValidationError[];
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    const requestStartTime = Date.now();
    const requestId = (request.headers["x-request-id"] as string) || uuidv4();

    const errorDetails = this.getErrorDetails(exception);
    const processingTime = Date.now() - requestStartTime;

    const responseBody: ApiResponse<null> = {
      success: false,
      error: {
        code: errorDetails.code,
        message: errorDetails.message,
        ...(errorDetails.details && { details: errorDetails.details }),
        ...(errorDetails.errors && { errors: errorDetails.errors }),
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

    // Don't log 404s as errors
    if (errorDetails.status === HttpStatus.NOT_FOUND) {
      this.logger.warn({
        ...responseBody,
        requestMethod: request.method,
        requestQuery: request.query,
      });
    } else {
      // Log the full error details
      this.logger.error({
        exception: exception instanceof Error ? exception.stack : exception,
        ...responseBody,
        requestMethod: request.method,
        requestQuery: request.query,
        requestBody: this.sanitizeRequestBody(request.body),
        requestHeaders: this.sanitizeHeaders(request.headers),
      });
    }

    response.status(errorDetails.status).json(responseBody);
  }

  private getErrorDetails(exception: unknown): {
    status: HttpStatus;
    message: string;
    code: ErrorCode | string;
    details?: string;
    errors?: ValidationError[];
  } {
    if (this.isZodError(exception)) {
      return this.handleZodError(exception);
    }

    if (exception instanceof HttpException) {
      return this.handleHttpException(exception);
    }

    return this.handleUnknownError(exception);
  }

  private isZodError(
    exception: unknown,
  ): exception is ZodValidationException | ZodError {
    return (
      exception instanceof ZodValidationException ||
      exception instanceof ZodError
    );
  }

  private handleZodError(exception: ZodValidationException | ZodError): {
    status: HttpStatus;
    message: string;
    code: ErrorCode;
    errors: ValidationError[];
  } {
    const zodError =
      exception instanceof ZodValidationException
        ? exception.getZodError()
        : exception;

    const errors = zodError.errors.map((error) => ({
      field: error.path.join("."),
      message: this.formatZodErrorMessage(error.message),
      code: error.code.toLowerCase(),
    }));

    return {
      status: HttpStatus.BAD_REQUEST,
      message: "The provided data is invalid",
      code: ErrorCode.VALIDATION_ERROR,
      errors,
    };
  }

  private formatZodErrorMessage(message: string): string {
    // Convert Zod's default messages to more user-friendly ones
    return message
      .replace(/String/g, "Value")
      .replace(/Number/g, "Value")
      .replace(/must be/g, "should be")
      .replace(/Invalid/g, "Invalid value");
  }

  private handleHttpException(exception: HttpException): {
    status: HttpStatus;
    message: string;
    code: ErrorCode | string;
    details?: string;
    errors?: ValidationError[];
  } {
    const status = exception.getStatus();
    const response = exception.getResponse() as HttpExceptionResponse;

    if (exception instanceof UnauthorizedException) {
      return {
        status,
        code: ErrorCode.UNAUTHORIZED,
        message: "Authentication is required to access this resource",
        details: this.getExceptionMessage(
          response,
          "Please sign in to continue",
        ),
      };
    }

    if (exception instanceof ForbiddenException) {
      return {
        status,
        code: ErrorCode.FORBIDDEN,
        message: "You don't have permission to access this resource",
        details: this.getExceptionMessage(response, "Insufficient permissions"),
      };
    }

    if (exception instanceof NotFoundException) {
      return {
        status,
        code: ErrorCode.NOT_FOUND,
        message: "The requested resource was not found",
        details: this.getExceptionMessage(response),
      };
    }

    if (exception instanceof BadRequestException) {
      return {
        status,
        code: ErrorCode.INVALID_REQUEST,
        message: "The request contains invalid data",
        details: this.getExceptionMessage(response),
        errors: response.errors,
      };
    }

    // Handle other HTTP exceptions
    return {
      status,
      message: this.getExceptionMessage(response, "An error occurred"),
      code: response.code || this.getErrorCode(status),
      errors: response.errors,
    };
  }

  private getExceptionMessage(
    response: HttpExceptionResponse,
    defaultMessage?: string,
  ): string {
    if (typeof response === "string") {
      return response;
    }

    if (Array.isArray(response.message)) {
      return response.message[0] || defaultMessage || "An error occurred";
    }
    return (
      (response.message as string) || defaultMessage || "An error occurred"
    );
  }

  private handleUnknownError(exception: unknown): {
    status: HttpStatus;
    message: string;
    code: ErrorCode;
    details?: string;
  } {
    const isProduction = process.env.NODE_ENV === "production";
    const errorMessage =
      exception instanceof Error ? exception.message : String(exception);

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: "An unexpected error occurred",
      code: ErrorCode.INTERNAL_ERROR,
      details: isProduction
        ? "Our team has been notified and is working to resolve the issue"
        : errorMessage,
    };
  }

  private getErrorCode(status: number): ErrorCode {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return ErrorCode.INVALID_REQUEST;
      case HttpStatus.UNAUTHORIZED:
        return ErrorCode.UNAUTHORIZED;
      case HttpStatus.FORBIDDEN:
        return ErrorCode.FORBIDDEN;
      case HttpStatus.NOT_FOUND:
        return ErrorCode.NOT_FOUND;
      case HttpStatus.CONFLICT:
        return ErrorCode.CONFLICT;
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return ErrorCode.BUSINESS_ERROR;
      case HttpStatus.TOO_MANY_REQUESTS:
        return ErrorCode.TOO_MANY_REQUESTS;
      default:
        return ErrorCode.INTERNAL_ERROR;
    }
  }

  private sanitizeRequestBody(
    body: Record<string, unknown>,
  ): Record<string, unknown> {
    if (!body) {
      return {};
    }

    const sensitiveFields = ["password", "token", "secret", "authorization"];
    const sanitized = { ...body };

    for (const field of sensitiveFields) {
      if (field in sanitized) {
        sanitized[field] = "[REDACTED]";
      }
    }

    return sanitized;
  }

  private sanitizeHeaders(
    headers: Record<string, unknown>,
  ): Record<string, unknown> {
    if (!headers) {
      return {};
    }

    const sensitiveHeaders = ["authorization", "cookie", "x-api-key"];
    const sanitized = { ...headers };

    for (const header of sensitiveHeaders) {
      if (header in sanitized) {
        sanitized[header] = "[REDACTED]";
      }
    }

    return sanitized;
  }
}
