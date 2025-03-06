import { HttpException, HttpStatus, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import {
  ApiError,
  ApiResponse,
  ErrorCode,
  ValidationError,
} from "@learnify/types";
import { Request } from "express";
import { ZodError } from "zod";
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
      [key: string]: unknown;
    };

function handleHttpException(error: HttpException): {
  statusCode: number;
  errorCode: ErrorCode;
  message: string;
  validationErrors?: ValidationError[];
} {
  const statusCode = error.getStatus();
  const errorResponse = error.getResponse() as HttpExceptionResponse;
  let message = "An unexpected error occurred";
  let validationErrors: ValidationError[] | undefined;
  let errorCode = mapHttpStatusToErrorCode(statusCode);

  if (typeof errorResponse === "string") {
    message = errorResponse;
  } else if (typeof errorResponse === "object" && errorResponse !== null) {
    message = errorResponse.message ? String(errorResponse.message) : message;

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

  return { statusCode, errorCode, message, validationErrors };
}

function handleZodError(
  error: ZodError,
  isProduction: boolean,
): {
  statusCode: number;
  errorCode: ErrorCode;
  message: string;
  validationErrors: ValidationError[];
  details?: string;
} {
  const statusCode = HttpStatus.BAD_REQUEST;
  const errorCode = ErrorCode.VALIDATION_ERROR;
  const message = "The provided data is invalid";

  const validationErrors = error.errors.map((err) => {
    const fieldPath = err.path.length > 0 ? err.path.join(".") : "unknown";
    return {
      field: fieldPath,
      message: formatZodErrorMessage(err.message),
      code: err.code.toLowerCase(),
    };
  });

  const details = isProduction
    ? undefined
    : error.format()._errors?.join(", ") || "Validation failed";

  return { statusCode, errorCode, message, validationErrors, details };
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
  } else if (error instanceof ZodError) {
    const result = handleZodError(error, options.isProduction);
    statusCode = result.statusCode;
    errorCode = result.errorCode;
    message = result.message;
    validationErrors = result.validationErrors;
    details = result.details;
  } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const prismaError = processPrismaError(error);
    statusCode = prismaError.statusCode;
    errorCode = prismaError.errorCode;
    message = prismaError.message;
    details = prismaError.details;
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

function processPrismaError(exception: Prisma.PrismaClientKnownRequestError): {
  statusCode: number;
  errorCode: ErrorCode;
  message: string;
  details?: string;
} {
  let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
  let errorCode = ErrorCode.INTERNAL_ERROR;
  let message = "Database error";
  let details: string | undefined;

  switch (exception.code) {
    case "P2002": {
      statusCode = HttpStatus.CONFLICT;
      errorCode = ErrorCode.CONFLICT;
      const target = exception.meta?.target as string[] | undefined;
      const field = target ? target.join(", ") : "field";
      message = `A record with this ${field} already exists`;
      break;
    }
    case "P2003": {
      statusCode = HttpStatus.BAD_REQUEST;
      errorCode = ErrorCode.INVALID_REQUEST;
      message = "Related record not found";
      break;
    }
    case "P2001":
    case "P2018":
    case "P2025": {
      statusCode = HttpStatus.NOT_FOUND;
      errorCode = ErrorCode.NOT_FOUND;
      message = "Record not found";
      break;
    }
    case "P2011": {
      statusCode = HttpStatus.BAD_REQUEST;
      errorCode = ErrorCode.INVALID_REQUEST;
      message = "Required field missing";
      break;
    }
    default:
      details = `${exception.code}: ${exception.message}`;
  }

  return { statusCode, errorCode, message, details };
}

function formatZodErrorMessage(message: string): string {
  return message
    .replace(/String/g, "Value")
    .replace(/Number/g, "Value")
    .replace(/must be/g, "should be")
    .replace(/Invalid/g, "Invalid value")
    .trim();
}
