import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Inject,
  Logger,
} from "@nestjs/common";
import { ApiResponse, ErrorCode, ValidationError } from "@learnify/types";
import { Request, Response } from "express";
import { ZodValidationException } from "nestjs-zod";
import { ZodError } from "zod";

import { AppConfigService } from "../config/config.service";
import { createApiError } from "../utils/error.utils";
import {
  calculateProcessingTime,
  createResponseMetadata,
  setupRequestTracking,
} from "../utils/request.utils";

@Catch(ZodValidationException, ZodError)
export class ZodValidationExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ZodValidationExceptionFilter.name);

  constructor(
    @Inject(AppConfigService) private readonly configService: AppConfigService,
  ) {}

  catch(
    exception: ZodValidationException | ZodError,
    host: ArgumentsHost,
  ): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const requestId = setupRequestTracking(request, response);
    const apiVersion = this.configService.get("API_VERSION", "1.0.0");
    const isProduction =
      this.configService.get("NODE_ENV", "development") === "production";

    try {
      const zodError =
        exception instanceof ZodValidationException
          ? exception.getZodError()
          : exception;

      const validationErrors: ValidationError[] = zodError.errors.map((err) => {
        const fieldPath = err.path.length > 0 ? err.path.join(".") : "unknown";
        return {
          field: fieldPath,
          message: this.formatZodErrorMessage(err.message),
          code: err.code.toLowerCase(),
        };
      });

      const details = isProduction
        ? undefined
        : zodError.format()._errors?.join(", ") || "Validation failed";

      const apiError = createApiError(
        ErrorCode.VALIDATION_ERROR,
        "The provided data is invalid",
        details,
        validationErrors,
      );

      if (!isProduction && exception.stack) {
        apiError.stack = exception.stack;
      }

      const processingTime = calculateProcessingTime(request);
      const meta = createResponseMetadata(
        request,
        HttpStatus.BAD_REQUEST,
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

      this.logValidationError(requestId, errorResponse, request);

      response.status(HttpStatus.BAD_REQUEST).json(errorResponse);
    } catch (error) {
      this.logger.error(
        `[${requestId}] Error in ZodValidationExceptionFilter: ${error instanceof Error ? error.message : "Unknown error"}`,
        error instanceof Error ? error.stack : undefined,
      );

      const fallbackError = createApiError(
        ErrorCode.INTERNAL_ERROR,
        "Internal server error",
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

  private formatZodErrorMessage(message: string): string {
    return message
      .replace(/String/g, "Value")
      .replace(/Number/g, "Value")
      .replace(/must be/g, "should be")
      .replace(/Invalid/g, "Invalid value")
      .trim();
  }

  private logValidationError(
    requestId: string,
    errorResponse: ApiResponse<null>,
    request: Request,
  ): void {
    if (this.configService.get("NODE_ENV") === "development") {
      this.logger.debug(
        `[${requestId}] Validation error details: ${JSON.stringify(
          errorResponse.error,
        )}`,
      );
    }

    this.logger.warn(
      `[${requestId}] Validation failed for ${request.method} ${request.url}`,
    );
  }
}
