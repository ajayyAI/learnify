import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { ApiResponse } from "@learnify/types";
import { Request, Response } from "express";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";

import { AppConfigService } from "../config/config.service";
import {
  calculateProcessingTimeFromStart,
  setupRequestTracking,
} from "../utils/request.utils";
import {
  addRateLimitInfo,
  createApiResponse,
  createFallbackResponse,
  isApiResponse,
  logTransformationError,
  updateExistingApiResponse,
} from "../utils/response-transform.utils";

@Injectable()
export class ApiResponseInterceptor<T>
  implements NestInterceptor<T, ApiResponse<T>>
{
  private readonly apiVersion: string;
  private readonly isProduction: boolean;

  constructor(private readonly configService: AppConfigService) {
    this.apiVersion = this.configService.get("API_VERSION", "1.0.0");
    this.isProduction =
      this.configService.get("NODE_ENV", "development") === "production";
  }

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    const handler = context.getHandler();

    // Check if this endpoint should skip the response interceptor
    const skipResponseInterceptor = Reflect.getMetadata(
      "skipResponseInterceptor",
      handler,
    );
    if (skipResponseInterceptor) {
      // Skip transformation for endpoints that need to return raw data
      return next.handle();
    }

    const requestId = setupRequestTracking(request, response);
    const startTime = Date.now();

    return next
      .handle()
      .pipe(
        map((data) =>
          this.transformSuccessResponse(
            data,
            request,
            response,
            requestId,
            startTime,
          ),
        ),
      );
  }

  private transformSuccessResponse(
    data: unknown,
    request: Request,
    response: Response,
    requestId: string,
    startTime: number,
  ): ApiResponse<T> {
    try {
      const processingTime = calculateProcessingTimeFromStart(startTime);
      const statusCode = response.statusCode || 200;

      let responseWithRateLimit: ApiResponse<T>;

      if (isApiResponse<T>(data)) {
        responseWithRateLimit = updateExistingApiResponse(
          data,
          request,
          requestId,
          statusCode,
          processingTime,
          this.apiVersion,
        );
      } else {
        responseWithRateLimit = createApiResponse(
          data as T,
          request,
          requestId,
          statusCode,
          processingTime,
          this.apiVersion,
        );
      }

      responseWithRateLimit.meta = addRateLimitInfo(
        responseWithRateLimit.meta,
        response,
      );

      return responseWithRateLimit;
    } catch (error) {
      logTransformationError(error, requestId);

      return createFallbackResponse(
        data as T,
        request,
        response,
        requestId,
        startTime,
        this.apiVersion,
      );
    }
  }
}
