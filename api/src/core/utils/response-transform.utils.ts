import { ApiResponse, ApiResponseMeta, PaginatedResponse } from '@/core/types';
import { HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';
import { isPaginatedResponse } from './pagination.utils';
import { calculateProcessingTime } from './request.utils';

const logger = new Logger('ResponseTransformUtils');

export function isApiResponse<T>(data: unknown): data is ApiResponse<T> {
  return (
    data !== null &&
    typeof data === 'object' &&
    'success' in data &&
    'meta' in data &&
    typeof (data as Record<string, unknown>).meta === 'object'
  );
}

function createBaseMeta(
  request: Request,
  requestId: string,
  statusCode: number,
  processingTime: number,
  apiVersion: string,
): ApiResponseMeta {
  return {
    timestamp: new Date().toISOString(),
    requestId,
    path: request.url,
    method: request.method,
    statusCode,
    processingTime,
    apiVersion,
  };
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

  // Only log this in development - it's a development concern, not production
  if (
    apiResponse.error &&
    apiResponse.data !== null &&
    process.env.NODE_ENV !== 'production'
  ) {
    logger.warn(
      `[${requestId}] Response contains both data and error; setting data to null`,
    );
    apiResponse.data = null;
  } else if (apiResponse.error && apiResponse.data !== null) {
    // Silently fix in production
    apiResponse.data = null;
  }

  // Merge with existing meta, preserving existing values where present
  apiResponse.meta = {
    ...createBaseMeta(
      request,
      requestId,
      statusCode,
      processingTime,
      apiVersion,
    ),
    ...apiResponse.meta,
    // Ensure these critical fields are always updated
    timestamp: apiResponse.meta.timestamp || new Date().toISOString(),
    requestId: apiResponse.meta.requestId || requestId,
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
  const baseMeta = createBaseMeta(
    request,
    requestId,
    statusCode,
    processingTime,
    apiVersion,
  );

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
      meta: baseMeta,
    };
  }

  return {
    success: true,
    data: data === undefined ? null : data,
    meta: baseMeta,
  };
}

export function createFallbackResponse<T>(
  data: T,
  request: Request,
  response: Response,
  requestId: string,
  apiVersion: string,
): ApiResponse<T> {
  const processingTime = calculateProcessingTime(request);

  // Only log fallback usage in development/debug mode
  if (
    process.env.NODE_ENV !== 'production' ||
    process.env.LOG_LEVEL === 'debug'
  ) {
    logger.warn(
      `[${requestId}] Using fallback response due to transformation error`,
    );
  }

  return {
    success: true,
    data: data === undefined ? null : data,
    meta: createBaseMeta(
      request,
      requestId,
      response.statusCode || HttpStatus.OK,
      processingTime,
      apiVersion,
    ),
  };
}

export function logTransformationError(
  error: unknown,
  requestId: string,
): void {
  logger.error(
    `[${requestId}] Error transforming response: ${error instanceof Error ? error.message : 'Unknown error'}`,
    error instanceof Error ? error.stack : undefined,
  );
}

export function addRateLimitInfo(
  meta: ApiResponseMeta,
  response: Response,
): ApiResponseMeta {
  const rateLimit = response.getHeader('X-RateLimit-Limit');
  const rateRemaining = response.getHeader('X-RateLimit-Remaining');
  const rateReset = response.getHeader('X-RateLimit-Reset');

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
