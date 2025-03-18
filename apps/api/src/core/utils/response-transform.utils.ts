import { HttpStatus, Logger } from "@nestjs/common";
import {
  ApiResponse,
  ApiResponseMeta,
  PaginatedResponse,
} from "@learnify/types";
import { Request, Response } from "express";
import { isPaginatedResponse } from "./pagination.utils";

const logger = new Logger("ResponseTransformUtils");

export function isApiResponse<T>(data: unknown): data is ApiResponse<T> {
  return (
    data !== null &&
    typeof data === "object" &&
    "success" in data &&
    "meta" in data &&
    typeof (data as Record<string, unknown>).meta === "object"
  );
}

export function updateExistingApiResponse<T>(
  apiResponse: ApiResponse<T>,
  request: Request,
  requestId: string,
  statusCode: number,
  processingTime: number,
  apiVersion: string,
): ApiResponse<T> {
  if (apiResponse.data === undefined) {
    apiResponse.data = null;
  }

  if (apiResponse.error && apiResponse.data !== null) {
    logger.warn(
      `[${requestId}] Response contains both data and error; setting data to null`,
    );
    apiResponse.data = null;
  }

  apiResponse.meta = {
    ...apiResponse.meta,
    timestamp: apiResponse.meta.timestamp || new Date().toISOString(),
    requestId: apiResponse.meta.requestId || requestId,
    path: apiResponse.meta.path || request.url,
    method: apiResponse.meta.method || request.method,
    statusCode: apiResponse.meta.statusCode || statusCode,
    processingTime: apiResponse.meta.processingTime || processingTime,
    apiVersion,
  };

  return apiResponse;
}

export function createApiResponse<T>(
  data: T,
  request: Request,
  requestId: string,
  statusCode: number,
  processingTime: number,
  apiVersion: string,
): ApiResponse<T> {
  if (isPaginatedResponse(data)) {
    const paginatedData = data as PaginatedResponse<unknown>;
    return {
      success: true,
      data: {
        items: paginatedData.items,
        meta: {
          pagination: {
            ...paginatedData.meta.pagination,
            totalPages: Math.max(1, paginatedData.meta.pagination.totalPages),
          },
        },
      } as unknown as T,
      meta: {
        timestamp: new Date().toISOString(),
        requestId,
        path: request.url,
        method: request.method,
        statusCode,
        processingTime,
        apiVersion,
      },
    };
  }

  const responseData = data === undefined ? null : data;
  return {
    success: true,
    data: responseData,
    meta: {
      timestamp: new Date().toISOString(),
      requestId,
      path: request.url,
      method: request.method,
      statusCode,
      processingTime,
      apiVersion,
    },
  };
}

export function createFallbackResponse<T>(
  data: T,
  request: Request,
  response: Response,
  requestId: string,
  startTime: number,
  apiVersion: string,
): ApiResponse<T> {
  const processingTime = Date.now() - startTime;

  logger.warn(
    `[${requestId}] Using fallback response due to transformation error`,
  );

  return {
    success: true,
    data: data === undefined ? null : data,
    meta: {
      timestamp: new Date().toISOString(),
      requestId,
      path: request.url,
      method: request.method,
      statusCode: response.statusCode || HttpStatus.OK,
      processingTime,
      apiVersion,
    },
  };
}

export function logTransformationError(
  error: unknown,
  requestId: string,
): void {
  logger.error(
    `[${requestId}] Error transforming response: ${error instanceof Error ? error.message : "Unknown error"}`,
    error instanceof Error ? error.stack : undefined,
  );
}

export function addRateLimitInfo(
  meta: ApiResponseMeta,
  response: Response,
): ApiResponseMeta {
  const rateLimit = response.getHeader("X-RateLimit-Limit");
  const rateRemaining = response.getHeader("X-RateLimit-Remaining");
  const rateReset = response.getHeader("X-RateLimit-Reset");

  if (rateLimit && rateRemaining && rateReset) {
    return {
      ...meta,
      rateLimit: {
        limit: Number(rateLimit),
        remaining: Number(rateRemaining),
        reset: Number(rateReset),
      },
    };
  }

  return meta;
}
