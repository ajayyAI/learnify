import { Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";

/**
 * Extracts or generates a request ID from the request headers
 */
export function getRequestId(request: Request): string {
  return (request.headers["x-request-id"] as string) || uuidv4();
}

/**
 * Ensures the request has a request ID and sets it in both request and response headers
 */
export function ensureRequestId(request: Request, response: Response): string {
  const requestId = getRequestId(request);

  if (!request.headers["x-request-id"]) {
    request.headers["x-request-id"] = requestId;
    response.setHeader("x-request-id", requestId);
  }

  return requestId;
}

/**
 * Calculates the processing time for a request if the start time is available
 */
export function calculateProcessingTime(request: Request): number | undefined {
  const startTime = request.headers["x-request-start-time"] as string;

  if (!startTime) {
    return undefined;
  }

  try {
    return Date.now() - Number.parseInt(startTime, 10);
  } catch (_error) {
    return undefined;
  }
}

/**
 * Sets the start time for a request in the request headers
 */
export function setRequestStartTime(request: Request): number {
  const startTime = Date.now();
  request.headers["x-request-start-time"] = startTime.toString();
  return startTime;
}

/**
 * Creates a standard metadata object for API responses
 */
export function createResponseMetadata(
  request: Request,
  statusCode: number,
  requestId: string,
  processingTime?: number,
): {
  timestamp: string;
  requestId: string;
  path: string;
  method: string;
  statusCode: number;
  processingTime?: number;
} {
  return {
    timestamp: new Date().toISOString(),
    requestId,
    path: request.url,
    method: request.method,
    statusCode,
    ...(processingTime !== undefined && { processingTime }),
  };
}
