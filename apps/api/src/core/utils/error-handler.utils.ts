import { HttpException, HttpStatus, Logger } from "@nestjs/common";
import {
  ApiError,
  ApiResponse,
  ErrorCode,
  ValidationError,
} from "@learnify/types";
import { Request } from "express";

import { createApiError, mapHttpStatusToErrorCode } from "./error.utils";
import { createResponseMetadata } from "./request.utils";

const logger = new Logger("ErrorHandlerUtils");

const VALIDATION_MESSAGE_REGEX = /^(.+?)\s(.+)$/;

export interface ErrorHandlerOptions {
  isProduction: boolean;
  apiVersion: string;
}

type HttpExceptionResponse =
  | string
  | {
      message: string | string[];
      details?: string | string[];
      [key: string]: unknown;
    };

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
function handleHttpException(error: HttpException): {
  statusCode: number;
  errorCode: ErrorCode;
  message: string;
  details?: string;
  validationErrors?: ValidationError[];
} {
  const statusCode = error.getStatus();
  const errorResponse = error.getResponse() as HttpExceptionResponse;
  let message = "An unexpected error occurred";
  let validationErrors: ValidationError[] | undefined;
  let details: string | undefined;
  let errorCode = mapHttpStatusToErrorCode(statusCode);

  if (typeof errorResponse === "string") {
    message = errorResponse;
  } else if (typeof errorResponse === "object" && errorResponse !== null) {
    message = errorResponse.message ? String(errorResponse.message) : message;

    if (errorResponse.details) {
      if (typeof errorResponse.details === "string") {
        details = errorResponse.details;
      } else if (Array.isArray(errorResponse.details)) {
        if (statusCode === HttpStatus.BAD_REQUEST) {
          validationErrors = errorResponse.details.map((detail) => ({
            field: "validation",
            message:
              typeof detail === "string" ? detail : JSON.stringify(detail),
            code: "validation_error",
          }));
        } else {
          details = Array.isArray(errorResponse.details)
            ? errorResponse.details.join(", ")
            : JSON.stringify(errorResponse.details);
        }
      }
    }

    // Handle validation errors from class-validator
    if (Array.isArray(errorResponse.message)) {
      errorCode = ErrorCode.VALIDATION_ERROR;
      message = "Validation failed";
      validationErrors = errorResponse.message.map((msg) => {
        const matches = String(msg).match(VALIDATION_MESSAGE_REGEX);
        return {
          field: matches ? matches[1] : "unknown",
          message: matches ? matches[2] : msg,
          code: "invalid_field" as const,
        };
      });
    }
  }

  return { statusCode, errorCode, message, details, validationErrors };
}

export function processError(
  error: unknown,
  options: ErrorHandlerOptions,
): {
  statusCode: number;
  apiError: ApiError;
} {
  let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
  let errorCode = ErrorCode.INTERNAL_ERROR;
  let message = "An unexpected error occurred";
  let details: string | undefined;
  let validationErrors: ValidationError[] | undefined;
  let stack: string | undefined;

  if (error instanceof HttpException) {
    const result = handleHttpException(error);
    statusCode = result.statusCode;
    errorCode = result.errorCode;
    message = result.message;
    validationErrors = result.validationErrors;
    details = result.details;
  } else if (error instanceof Error) {
    message = error.message;
    stack = error.stack;
  }

  if (stack && !options.isProduction) {
    details = stack;
  }

  const apiError = createApiError(
    errorCode,
    message,
    details,
    validationErrors,
  );

  if (!options.isProduction && stack) {
    apiError.stack = stack;
  }

  return { statusCode, apiError };
}

export function handleApiError(
  error: unknown,
  request: Request,
  requestId: string,
  startTime: number,
  apiVersion: string,
  isProduction: boolean,
): HttpException {
  const processingTime = Date.now() - startTime;

  try {
    const { statusCode, apiError } = processError(error, {
      isProduction,
      apiVersion,
    });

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

    return new HttpException(errorResponse, statusCode);
  } catch (processingError) {
    logger.error(
      `[${requestId}] Error while processing error: ${processingError instanceof Error ? processingError.message : "Unknown error"}`,
      processingError instanceof Error ? processingError.stack : undefined,
    );

    const fallbackError = createApiError(
      ErrorCode.INTERNAL_ERROR,
      "Internal server error",
    );
    const meta = createResponseMetadata(
      request,
      HttpStatus.INTERNAL_SERVER_ERROR,
      requestId,
      processingTime,
      apiVersion,
    );

    return new HttpException(
      { success: false, data: null, error: fallbackError, meta },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
