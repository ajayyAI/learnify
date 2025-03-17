import { Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";

export function getRequestId(request: Request): string {
  return (request.headers["x-request-id"] as string) || uuidv4();
}

export function ensureRequestId(request: Request, response: Response): string {
  const requestId = getRequestId(request);

  if (!request.headers["x-request-id"]) {
    request.headers["x-request-id"] = requestId;
    response.setHeader("x-request-id", requestId);
  }

  return requestId;
}

export function calculateProcessingTime(request: Request): number {
  const startTime = request.headers["x-request-start-time"] as string;

  if (!startTime) {
    return 0;
  }

  try {
    return Date.now() - Number.parseInt(startTime, 10);
  } catch (_error) {
    return 0;
  }
}

export function setRequestStartTime(request: Request): number {
  const startTime = Date.now();
  request.headers["x-request-start-time"] = startTime.toString();
  return startTime;
}

export function setupRequestTracking(
  request: Request,
  response: Response,
): string {
  const requestId = getRequestId(request);

  if (!request.headers["x-request-id"]) {
    request.headers["x-request-id"] = requestId;
    response.setHeader("x-request-id", requestId);
  }

  const startTime = Date.now();
  request.headers["x-request-start-time"] = startTime.toString();

  return requestId;
}

export function calculateProcessingTimeFromStart(startTime: number): number {
  return Date.now() - startTime;
}

export function createResponseMetadata(
  request: Request,
  statusCode: number,
  requestId: string,
  processingTime: number,
  apiVersion?: string,
): {
  timestamp: string;
  requestId: string;
  path: string;
  method: string;
  statusCode: number;
  processingTime: number;
  apiVersion?: string;
} {
  return {
    timestamp: new Date().toISOString(),
    requestId,
    path: request.url,
    method: request.method,
    statusCode,
    processingTime,
    ...(apiVersion && { apiVersion }),
  };
}
