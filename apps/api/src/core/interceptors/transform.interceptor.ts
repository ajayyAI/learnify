import {
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Injectable,
  Logger,
  NestInterceptor,
} from "@nestjs/common";
import { Request, Response } from "express";
import { Observable } from "rxjs";
import { catchError, map } from "rxjs/operators";
import { v4 as uuidv4 } from "uuid";
import { ApiResponse } from "../../shared/interfaces/api-response.interface";

export interface PaginatedResponse<T> {
  items: T[];
  meta: {
    page: number;
    limit: number;
    totalItems: number;
  };
}

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, ApiResponse<T>>
{
  private readonly logger = new Logger(TransformInterceptor.name);

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    const requestStartTime = Date.now();
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    const requestId = (request.headers["x-request-id"] as string) || uuidv4();

    // Log incoming request
    this.logger.log({
      message: "Incoming request",
      requestId,
      method: request.method,
      path: request.path,
      query: request.query,
      // Remove sensitive data from logging
      body: this.redactSensitiveData(request.body),
    });

    return next.handle().pipe(
      map((data) => {
        const processingTime = Date.now() - requestStartTime;
        const statusCode = response.statusCode || HttpStatus.OK;

        // Extract any custom metadata and pagination info
        const customMeta = { ...(data?.meta || {}) };
        if (data?.meta) {
          data.meta = undefined;
        }

        // Handle paginated responses
        const paginationMeta = this.extractPaginationMeta(data);

        // Construct standardized response
        const apiResponse: ApiResponse<T> = {
          success: true,
          data,
          meta: {
            timestamp: new Date().toISOString(),
            requestId,
            path: request.path,
            method: request.method,
            statusCode,
            processingTime,
            ...(paginationMeta && { pagination: paginationMeta }),
            ...customMeta,
          },
        };

        // Log response
        this.logger.log({
          message: "Outgoing response",
          requestId,
          statusCode,
          processingTime,
          path: request.path,
        });

        return apiResponse;
      }),
      catchError((error) => {
        const processingTime = Date.now() - requestStartTime;

        // Log error
        this.logger.error({
          message: "Request error",
          requestId,
          error: {
            name: error.name,
            message: error.message,
            stack: error.stack,
          },
          path: request.path,
          processingTime,
        });

        throw error;
      }),
    );
  }

  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  private extractPaginationMeta(data: any) {
    if (!this.isPaginatedResponse(data)) {
      return null;
    }

    const { meta } = data;
    const totalPages = Math.ceil(meta.totalItems / meta.limit);
    const page = meta.page || 1;

    return {
      page,
      limit: meta.limit,
      totalItems: meta.totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    };
  }

  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  private isPaginatedResponse(data: any): data is PaginatedResponse<T> {
    return (
      data &&
      Array.isArray(data.items) &&
      data.meta &&
      typeof data.meta.totalItems === "number" &&
      typeof data.meta.limit === "number"
    );
  }

  // Add helper method to redact sensitive data
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  private redactSensitiveData(data: any): any {
    if (!data) {
      return data;
    }

    const sensitiveFields = [
      "password",
      "newPassword",
      "token",
      "authorization",
      "cookie",
    ];
    const redacted = { ...data };

    for (const field of sensitiveFields) {
      if (field in redacted) {
        redacted[field] = "[REDACTED]";
      }
    }

    return redacted;
  }
}
