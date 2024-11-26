import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { PinoLogger } from "nestjs-pino";
import { ZodError } from "zod";
import { ZodValidationException } from "nestjs-zod";

interface ErrorResponse {
  statusCode: number;
  timestamp: string;
  path: string;
  message: string | object;
  code?: string;
  errors?: any[];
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
    const request = ctx.getRequest();
    const response = ctx.getResponse();

    const responseBody = this.createResponseBody(exception, request, httpAdapter);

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
    request: any,
    httpAdapter: any,
  ): ErrorResponse {
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | object = "Internal server error";
    let code = "INTERNAL_SERVER_ERROR";
    let errors: any[] | undefined;

    // Handle Zod Validation Errors
    if (exception instanceof ZodValidationException || exception instanceof ZodError) {
      status = HttpStatus.BAD_REQUEST;
      code = "VALIDATION_ERROR";
      const zodError = exception instanceof ZodValidationException
        ? exception.getZodError()
        : exception;
      
      errors = zodError.errors.map(error => ({
        field: error.path.join('.'),
        message: error.message,
        code: error.code,
      }));

      message = "Validation failed";
    }
    // Handle HTTP Exceptions
    else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const response = exception.getResponse() as any;
      
      if (exception instanceof UnauthorizedException) {
        code = "UNAUTHORIZED";
        message = response.message || "Unauthorized access";
      } else if (exception instanceof ForbiddenException) {
        code = "FORBIDDEN";
        message = response.message || "Access forbidden";
      } else if (exception instanceof NotFoundException) {
        code = "NOT_FOUND";
        message = response.message || "Resource not found";
      } else if (exception instanceof BadRequestException) {
        code = "BAD_REQUEST";
        message = response.message || "Bad request";
        errors = response.errors;
      } else {
        message = response.message || response;
        code = response.code || this.getErrorCode(status);
        errors = response.errors;
      }
    } else if (exception instanceof Error) {
      message = "An unexpected error occurred";
      // Don't expose error details in production
      if (process.env.NODE_ENV !== "production") {
        message = exception.message;
      }
    }

    return {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: httpAdapter.getRequestUrl(request),
      message,
      code,
      ...(errors && { errors }),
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

  private sanitizeRequestBody(body: any): any {
    if (!body) return body;
    
    const sensitiveFields = ['password', 'token', 'secret', 'authorization'];
    const sanitized = { ...body };
    
    for (const field of sensitiveFields) {
      if (field in sanitized) {
        sanitized[field] = '[REDACTED]';
      }
    }
    
    return sanitized;
  }

  private sanitizeHeaders(headers: any): any {
    if (!headers) return headers;
    
    const sensitiveHeaders = ['authorization', 'cookie', 'x-api-key'];
    const sanitized = { ...headers };
    
    for (const header of sensitiveHeaders) {
      if (header in sanitized) {
        sanitized[header] = '[REDACTED]';
      }
    }
    
    return sanitized;
  }
}
