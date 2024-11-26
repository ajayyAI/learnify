import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ExceptionFilter,
  ForbiddenException,
  HttpException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { Request, Response } from "express";
import { PinoLogger } from "nestjs-pino";
import { ZodValidationException } from "nestjs-zod";
import { ZodError } from "zod";

interface ValidationError {
  field: string;
  message: string;
  code: string;
}

interface ErrorResponse {
  statusCode: number;
  timestamp: string;
  path: string;
  message: string | object;
  code?: string;
  errors?: ValidationError[];
}

interface ErrorDetails {
  status: number;
  message: string | object;
  code: string;
  errors?: ValidationError[];
}

interface HttpExceptionResponse {
  message: string | string[];
  error?: string;
  statusCode?: number;
  code?: string;
  errors?: ValidationError[];
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(AllExceptionsFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const responseBody = this.createResponseBody(
      exception,
      request,
      httpAdapter,
    );

    // Don't log 404s as errors
    if (responseBody.statusCode === HttpStatus.NOT_FOUND) {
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

    response.status(responseBody.statusCode).json(responseBody);
  }

  private createResponseBody(
    exception: unknown,
    request: Request,
    httpAdapter: HttpAdapterHost["httpAdapter"],
  ): ErrorResponse {
    const errorDetails = this.getErrorDetails(exception);

    return {
      statusCode: errorDetails.status,
      timestamp: new Date().toISOString(),
      path: httpAdapter.getRequestUrl(request),
      message: errorDetails.message,
      code: errorDetails.code,
      ...(errorDetails.errors && { errors: errorDetails.errors }),
    };
  }

  private getErrorDetails(exception: unknown): ErrorDetails {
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

  private handleZodError(
    exception: ZodValidationException | ZodError,
  ): ErrorDetails {
    const zodError =
      exception instanceof ZodValidationException
        ? exception.getZodError()
        : exception;

    const errors = zodError.errors.map((error) => ({
      field: error.path.join("."),
      message: error.message,
      code: error.code,
    }));

    return {
      status: HttpStatus.BAD_REQUEST,
      message: "Validation failed",
      code: "VALIDATION_ERROR",
      errors,
    };
  }

  private handleHttpException(exception: HttpException): ErrorDetails {
    const status = exception.getStatus();
    const response = exception.getResponse() as HttpExceptionResponse;

    if (exception instanceof UnauthorizedException) {
      return {
        status,
        code: "UNAUTHORIZED",
        message: this.getExceptionMessage(response, "Unauthorized access"),
      };
    }

    if (exception instanceof ForbiddenException) {
      return {
        status,
        code: "FORBIDDEN",
        message: this.getExceptionMessage(response, "Access forbidden"),
      };
    }

    if (exception instanceof NotFoundException) {
      return {
        status,
        code: "NOT_FOUND",
        message: this.getExceptionMessage(response, "Resource not found"),
      };
    }

    if (exception instanceof BadRequestException) {
      return {
        status,
        code: "BAD_REQUEST",
        message: this.getExceptionMessage(response, "Bad request"),
        errors: response.errors,
      };
    }

    return {
      status,
      message: this.getExceptionMessage(response),
      code: response.code || this.getErrorCode(status),
      errors: response.errors,
    };
  }

  private getExceptionMessage(
    response: HttpExceptionResponse,
    defaultMessage?: string,
  ): string {
    if (Array.isArray(response.message)) {
      return response.message[0] || defaultMessage || "An error occurred";
    }
    return response.message || defaultMessage || "An error occurred";
  }

  private handleUnknownError(exception: unknown): ErrorDetails {
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message:
        process.env.NODE_ENV !== "production" && exception instanceof Error
          ? exception.message
          : "An unexpected error occurred",
      code: "INTERNAL_SERVER_ERROR",
    };
  }

  private getErrorCode(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return "BAD_REQUEST";
      case HttpStatus.UNAUTHORIZED:
        return "UNAUTHORIZED";
      case HttpStatus.FORBIDDEN:
        return "FORBIDDEN";
      case HttpStatus.NOT_FOUND:
        return "NOT_FOUND";
      case HttpStatus.CONFLICT:
        return "CONFLICT";
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return "UNPROCESSABLE_ENTITY";
      case HttpStatus.TOO_MANY_REQUESTS:
        return "TOO_MANY_REQUESTS";
      default:
        return "INTERNAL_SERVER_ERROR";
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
