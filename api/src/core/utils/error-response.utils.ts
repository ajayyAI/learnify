import { ApiResponse, ErrorCode, ValidationError } from '@/core/types';
import { ArgumentsHost, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';

import { AppConfigService } from '../config/config.service';
import { createApiError } from './error.utils';
import {
  calculateProcessingTime,
  createResponseMetadata,
  getRequestId,
} from './request.utils';

export class ErrorResponseBuilder {
  private readonly logger = new Logger(ErrorResponseBuilder.name);

  constructor(private readonly configService: AppConfigService) {}

  buildErrorResponse(
    exception: unknown,
    host: ArgumentsHost,
    statusCode: number,
    errorCode: ErrorCode,
    message: string,
    details?: string,
    validationErrors?: ValidationError[],
  ): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const requestId = getRequestId(request);
    const apiVersion = this.configService.get('API_VERSION', '1.0.0');
    const isProduction = this.configService.isProd();

    try {
      const apiError = createApiError(
        errorCode,
        message,
        details,
        validationErrors,
      );

      if (!isProduction && exception instanceof Error && exception.stack) {
        apiError.stack = exception.stack;
      }

      const processingTime = calculateProcessingTime(request);
      const meta = createResponseMetadata(
        request,
        statusCode,
        requestId,
        processingTime,
        apiVersion,
      );

      const errorResponse: ApiResponse<null> = {
        success: false,
        data: null,
        error: apiError,
        meta,
      };

      response.status(statusCode).json(errorResponse);
    } catch (error) {
      this.handleFallbackError(error, response, request, requestId);
    }
  }

  private handleFallbackError(
    error: unknown,
    response: Response,
    request: Request,
    requestId: string,
  ): void {
    this.logger.error(
      `[${requestId}] Error in ErrorResponseBuilder: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`,
      error instanceof Error ? error.stack : undefined,
    );

    const apiVersion = this.configService.get('API_VERSION', '1.0.0');
    const fallbackError = createApiError(
      ErrorCode.INTERNAL_ERROR,
      'Internal server error',
    );

    const processingTime = calculateProcessingTime(request);
    const meta = createResponseMetadata(
      request,
      HttpStatus.INTERNAL_SERVER_ERROR,
      requestId,
      processingTime,
      apiVersion,
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      success: false,
      data: null,
      error: fallbackError,
      meta,
    });
  }
}
