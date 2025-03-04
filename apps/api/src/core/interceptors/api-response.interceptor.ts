import {
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Injectable,
  Logger,
  NestInterceptor,
} from "@nestjs/common";
import { ApiResponse } from "@learnify/types";
import { Request, Response } from "express";
import { Observable } from "rxjs";
import { catchError, map } from "rxjs/operators";
import {
  ResponseWithMetaPagination,
  extractPaginationData,
  getRequestId,
} from "../utils";

@Injectable()
export class ApiResponseInterceptor<T>
  implements NestInterceptor<T, ApiResponse<T>>
{
  private readonly logger = new Logger(ApiResponseInterceptor.name);

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const requestId = this.setupRequestTracking(request, response);
    const startTime = Date.now();

    return next.handle().pipe(
      map((data) =>
        this.transformResponse(data, request, response, requestId, startTime),
      ),
      catchError((error) => {
        throw error;
      }),
    );
  }

  private setupRequestTracking(request: Request, response: Response): string {
    const requestId = getRequestId(request);

    // Set request ID in headers if not already present
    if (!request.headers["x-request-id"]) {
      request.headers["x-request-id"] = requestId;
      response.setHeader("x-request-id", requestId);
    }

    // Record start time for processing time calculation
    const startTime = Date.now();
    request.headers["x-request-start-time"] = startTime.toString();

    return requestId;
  }

  /**
   * Transforms the response to the standard API response format
   */
  private transformResponse(
    data: unknown,
    request: Request,
    response: Response,
    requestId: string,
    startTime: number,
  ): ApiResponse<T> {
    try {
      // Calculate processing time
      const processingTime = Date.now() - startTime;

      // Get HTTP status code from response
      const statusCode = response.statusCode || HttpStatus.OK;

      // If response is already in ApiResponse format, ensure it has all required metadata
      if (this.isApiResponse(data)) {
        return this.updateExistingApiResponse(
          data,
          request,
          requestId,
          statusCode,
          processingTime,
        );
      }

      // Create a new standard API response
      return this.createApiResponse(
        data as T,
        request,
        requestId,
        statusCode,
        processingTime,
      );
    } catch (error) {
      // Log any errors that occur during response transformation
      this.logTransformationError(error, requestId);

      // Return a basic successful response if transformation fails
      return this.createFallbackResponse(
        data as T,
        request,
        response,
        requestId,
        startTime,
      );
    }
  }

  /**
   * Updates an existing ApiResponse with complete metadata
   */
  private updateExistingApiResponse(
    apiResponse: ApiResponse<T>,
    request: Request,
    requestId: string,
    statusCode: number,
    processingTime: number,
  ): ApiResponse<T> {
    // Update or add metadata
    apiResponse.meta = {
      ...apiResponse.meta,
      timestamp: apiResponse.meta.timestamp || new Date().toISOString(),
      requestId: apiResponse.meta.requestId || requestId,
      path: apiResponse.meta.path || request.url,
      method: apiResponse.meta.method || request.method,
      statusCode: apiResponse.meta.statusCode || statusCode,
      processingTime: apiResponse.meta.processingTime || processingTime,
    };

    return apiResponse;
  }

  /**
   * Creates a new ApiResponse with standard format
   */
  private createApiResponse(
    data: T,
    request: Request,
    requestId: string,
    statusCode: number,
    processingTime: number,
  ): ApiResponse<T> {
    // Extract pagination data if present in the response
    const pagination = extractPaginationData(
      data as ResponseWithMetaPagination,
    );

    // Create standard API response
    return {
      success: true,
      data,
      meta: {
        timestamp: new Date().toISOString(),
        requestId,
        path: request.url,
        method: request.method,
        statusCode,
        processingTime,
        ...(pagination && { pagination }),
      },
    };
  }

  /**
   * Creates a fallback response when transformation fails
   */
  private createFallbackResponse(
    data: T,
    request: Request,
    response: Response,
    requestId: string,
    startTime: number,
  ): ApiResponse<T> {
    return {
      success: true,
      data,
      meta: {
        timestamp: new Date().toISOString(),
        requestId,
        path: request.url,
        method: request.method,
        statusCode: response.statusCode || HttpStatus.OK,
        processingTime: Date.now() - startTime,
      },
    };
  }

  /**
   * Logs transformation errors
   */
  private logTransformationError(error: unknown, requestId: string): void {
    this.logger.error(
      `[${requestId}] Error transforming response: ${error instanceof Error ? error.message : "Unknown error"}`,
      error instanceof Error ? error.stack : undefined,
    );
  }

  /**
   * Type guard to check if a response is already in ApiResponse format
   */
  private isApiResponse(data: unknown): data is ApiResponse<T> {
    return (
      data !== null &&
      typeof data === "object" &&
      "success" in data &&
      "meta" in data &&
      typeof (data as Record<string, unknown>).meta === "object"
    );
  }
}
