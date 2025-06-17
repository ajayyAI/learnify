import { Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

/**
 * Context data to be included in log entries
 * @public
 */
export interface LogContext {
  userId?: string;
  requestId?: string;
  traceId?: string;
  module?: string;
  function?: string;
  [key: string]: unknown;
}

/**
 * Centralized logging service for the application
 * @public
 */
@Injectable()
export class AppLogger {
  constructor(private readonly logger: PinoLogger) {}

  /**
   * Debug level logging - typically for detailed diagnostic information
   */
  debug(message: string, context?: LogContext) {
    this.logger.debug({ ...context }, message);
  }

  /**
   * Info level logging - general application flow information
   */
  info(message: string, context?: LogContext) {
    this.logger.info({ ...context }, message);
  }

  /**
   * Warning level logging - potentially harmful situations
   */
  warn(message: string, context?: LogContext) {
    this.logger.warn({ ...context }, message);
  }

  /**
   * Error level logging - error events with exception details
   */
  error(message: string, error?: Error, context?: LogContext) {
    if (error) {
      this.logger.error({ err: error, ...context }, message);
    } else {
      this.logger.error({ ...context }, message);
    }
  }

  /**
   * Fatal level logging - very severe error events
   */
  fatal(message: string, error?: Error, context?: LogContext) {
    if (error) {
      this.logger.fatal({ err: error, ...context }, message);
    } else {
      this.logger.fatal({ ...context }, message);
    }
  }

  /**
   * Log business events for analytics and monitoring
   */
  event(
    eventName: string,
    data?: Record<string, unknown>,
    context?: LogContext,
  ) {
    this.logger.info(
      {
        eventType: 'business_event',
        eventName,
        eventData: data,
        ...context,
      },
      `Event: ${eventName}`,
    );
  }

  /**
   * Log performance metrics
   */
  performance(operation: string, duration: number, context?: LogContext) {
    this.logger.info(
      {
        performanceMetric: true,
        operation,
        duration,
        ...context,
      },
      `Performance: ${operation} took ${duration}ms`,
    );
  }

  /**
   * Log security events
   */
  security(
    message: string,
    severity: 'low' | 'medium' | 'high' | 'critical',
    context?: LogContext,
  ) {
    this.logger.warn(
      {
        securityEvent: true,
        severity,
        ...context,
      },
      `Security: ${message}`,
    );
  }

  /**
   * Log API usage for rate limiting and analytics
   */
  apiUsage(
    endpoint: string,
    method: string,
    statusCode: number,
    duration: number,
    context?: LogContext,
  ) {
    this.logger.info(
      {
        apiUsage: true,
        endpoint,
        method,
        statusCode,
        duration,
        ...context,
      },
      `API: ${method} ${endpoint} ${statusCode} ${duration}ms`,
    );
  }
}
