import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';

export function getRequestId(request: Request): string {
  return (request.headers['x-request-id'] as string) || uuidv4();
}

export function setupRequestTracking(
  request: Request,
  response: Response,
): string {
  const requestId = getRequestId(request);

  if (!request.headers['x-request-id']) {
    request.headers['x-request-id'] = requestId;
    response.setHeader('X-Request-ID', requestId);
  }

  const startTime = Date.now();
  request.headers['x-request-start-time'] = startTime.toString();

  return requestId;
}

export function calculateProcessingTime(request: Request): number {
  const startTime = request.headers['x-request-start-time'] as string;
  return startTime ? Date.now() - Number.parseInt(startTime, 10) : 0;
}

export function createResponseMetadata(
  request: Request,
  statusCode: number,
  requestId: string,
  processingTime: number,
  apiVersion?: string,
) {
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
