import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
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

@Catch(ZodValidationException, ZodError)
export class ZodValidationExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ZodValidationExceptionFilter.name);

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(
    exception: ZodValidationException | ZodError,
    host: ArgumentsHost,
  ): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    const requestStartTime = Date.now();
    const requestId = (request.headers["x-request-id"] as string) || uuidv4();

    const zodError =
      exception instanceof ZodValidationException
        ? exception.getZodError()
        : exception;

    const errors: ValidationError[] = zodError.errors.map((error) => ({
      field: error.path.join("."),
      message: this.formatZodErrorMessage(error.message),
      code: error.code.toLowerCase(),
    }));

    const processingTime = Date.now() - requestStartTime;

    const responseBody: ApiResponse<null> = {
      success: false,
      error: {
        code: ErrorCode.VALIDATION_ERROR,
        message: "The provided data is invalid",
        errors,
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId,
        path: httpAdapter.getRequestUrl(request),
        method: request.method,
        statusCode: HttpStatus.BAD_REQUEST,
        processingTime,
      },
    };

    this.logger.warn({
      ...responseBody,
      requestMethod: request.method,
      requestQuery: request.query,
      requestBody: this.sanitizeRequestBody(request.body),
      requestHeaders: this.sanitizeHeaders(request.headers),
    });

    response.status(HttpStatus.BAD_REQUEST).json(responseBody);
  }

  private formatZodErrorMessage(message: string): string {
    return message
      .replace(/String/g, "Value")
      .replace(/Number/g, "Value")
      .replace(/must be/g, "should be")
      .replace(/Invalid/g, "Invalid value");
  }

  private sanitizeRequestBody(
    body: Record<string, unknown>,
  ): Record<string, unknown> {
    if (!body) {
      return {};
    }
    const sanitized = { ...body };
    const sensitiveFields = ["password", "token", "secret", "key"];
    for (const field of sensitiveFields) {
      if (field in sanitized) {
        sanitized[field] = "***";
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
    const sanitized = { ...headers };
    const sensitiveHeaders = [
      "authorization",
      "cookie",
      "x-api-key",
      "x-auth-token",
    ];
    for (const header of sensitiveHeaders) {
      if (header in sanitized) {
        sanitized[header] = "***";
      }
    }
    return sanitized;
  }
}
