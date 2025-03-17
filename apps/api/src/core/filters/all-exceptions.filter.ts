import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Inject,
  Logger,
} from "@nestjs/common";
import { ApiResponse, ErrorCode } from "@learnify/types";
import { Request, Response } from "express";

import { AppConfigService } from "../config/config.service";
import { createApiError, getErrorMessage, getErrorStack } from "../utils";
import { handleApiError } from "../utils/error-handler.utils";
import {
  calculateProcessingTime,
  createResponseMetadata,
  setupRequestTracking,
} from "../utils/request.utils";

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(
    @Inject(AppConfigService) private readonly configService: AppConfigService,
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const requestId = setupRequestTracking(request, response);
    const startTime = Date.now();
    const apiVersion = this.configService.get("API_VERSION", "1.0.0");
    const isProduction =
      this.configService.get("NODE_ENV", "development") === "production";

    try {
      const httpException = handleApiError(
        exception,
        request,
        requestId,
        startTime,
        apiVersion,
        isProduction,
      );

      const statusCode = httpException.getStatus();
      const errorResponse = httpException.getResponse() as ApiResponse<null>;

      response.status(statusCode).json(errorResponse);

      this.logException(
        exception,
        requestId,
        statusCode,
        errorResponse.error?.message || "Unknown error",
      );
    } catch (error) {
      this.handleExceptionProcessingError(error, response, request, requestId);
    }
  }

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

  private handleExceptionProcessingError(
    error: unknown,
    response: Response,
    request: Request,
    requestId: string,
  ): void {
    this.logger.error(
      `[${requestId}] Error in exception filter: ${getErrorMessage(error)}`,
      getErrorStack(error),
    );

    const fallbackError = createApiError(
      ErrorCode.INTERNAL_ERROR,
      "Internal server error",
    );

    const processingTime = calculateProcessingTime(request);
    const apiVersion = this.configService.get("API_VERSION", "1.0.0");

    const meta = createResponseMetadata(
      request,
      HttpStatus.INTERNAL_SERVER_ERROR,
      requestId,
      processingTime,
      apiVersion,
    );

    try {
      response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        success: false,
        data: null,
        error: fallbackError,
        meta,
      });
    } catch (sendError) {
      this.logger.error(
        `[${requestId}] Failed to send error response: ${getErrorMessage(sendError)}`,
      );
    }
  }
}
