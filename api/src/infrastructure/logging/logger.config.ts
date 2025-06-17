import { randomUUID } from 'node:crypto';
import type { ServerResponse } from 'node:http';
import type {
  Request as ExpressRequest,
  Response as ExpressResponse,
} from 'express';
import { LoggerModule } from 'nestjs-pino';
import pino from 'pino';

interface LoggerConfig {
  serviceName: string;
  environment: string;
  version?: string;
}

export const createLoggerModule = (config: LoggerConfig) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const isDevelopment = process.env.NODE_ENV === 'development';

  return LoggerModule.forRoot({
    pinoHttp: {
      // Transport configuration
      transport: isProduction
        ? undefined
        : {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'yyyy-mm-dd HH:MM:ss',
              ignore: 'pid,hostname,context,service,environment',
              singleLine: false,
            },
          },

      stream: isProduction
        ? pino.transport({
            target: '@logtail/pino',
            options: {
              sourceToken: process.env.BETTER_STACK_SOURCE_TOKEN,
              options: { endpoint: process.env.BETTER_STACK_ENDPOINT },
            },
          })
        : undefined,

      // Auto-logging configuration
      autoLogging: {
        ignore: (req) => {
          // Skip logging for health checks and metrics endpoints
          const skipPaths = ['/health', '/metrics', '/ping', '/favicon.ico'];
          return skipPaths.some((path) => req.url?.includes(path));
        },
      },

      // Request serialization
      serializers: {
        req: (req: ExpressRequest) => {
          const contentType =
            (req.headers?.['content-type'] as string | undefined) || '';
          const base = {
            id: req.id,
            method: req.method,
            url: req.url,
            path: req.path,
            params: req.params,
            query: req.query,
            userAgent: req.headers?.['user-agent'],
            ip: req.ip || req.socket?.remoteAddress,
          };
          return !isProduction || contentType.includes('application/json')
            ? { ...base, body: req.body }
            : base;
        },
        // Response serialization with compatibility for both Express and native ServerResponse
        res: (res: ServerResponse) => {
          const isExpressResponse = (r: ServerResponse): r is ExpressResponse =>
            typeof (r as ExpressResponse).get === 'function';

          const getHeaderSafe = (
            name: string,
          ): string | number | string[] | undefined => {
            if (isExpressResponse(res)) {
              return res.get(name);
            }
            // biome-ignore lint/suspicious/noExplicitAny: <explanation>
            if (typeof (res as any).getHeader === 'function') {
              // biome-ignore lint/suspicious/noExplicitAny: <explanation>
              return (res as any).getHeader(name);
            }
            return undefined;
          };

          return {
            statusCode: res.statusCode,
            headers: {
              'content-type': getHeaderSafe('content-type'),
              'content-length': getHeaderSafe('content-length'),
            },
          };
        },
        err: (err) => ({
          type: err.constructor.name,
          message: err.message,
          stack: isProduction ? undefined : err.stack,
          code: err.code,
          statusCode: err.statusCode,
        }),
      },

      // Request ID generation
      genReqId: (req) => req.headers['x-request-id'] || randomUUID(),

      // Custom properties for all logs
      customProps: (req) => ({
        context: 'HTTP',
        service: config.serviceName,
        environment: config.environment,
        version: config.version || process.env.APP_VERSION || '1.0.0',
        timestamp: new Date().toISOString(),
        ...(req && {
          traceId: req.headers['x-trace-id'],
          correlationId: req.headers['x-correlation-id'],
        }),
      }),

      // Dynamic log levels based on response
      customLogLevel: (_req, res, error) => {
        if (error) return 'error';
        if (res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400) return 'warn';
        if (res.statusCode >= 300) return 'info';
        return isDevelopment ? 'debug' : 'info';
      },

      // Custom success messages
      customSuccessMessage: (req, res) => {
        return `${req.method} ${req.url} completed with status ${res.statusCode}`;
      },

      // Custom error messages
      customErrorMessage: (req, res, error) => {
        return `${req.method} ${req.url} failed with status ${res.statusCode}${
          error ? ` - ${error.message}` : ''
        }`;
      },

      // Data redaction for security
      redact: {
        paths: [
          // Authentication headers
          'req.headers.authorization',
          'req.headers.cookie',
          'req.headers["set-cookie"]',
          'req.headers["x-api-key"]',
          'req.headers["x-auth-token"]',
          'req.headers["x-access-token"]',
          'req.headers.bearer',

          // Request body sensitive fields
          'req.body.password',
          'req.body.newPassword',
          'req.body.oldPassword',
          'req.body.confirmPassword',
          'req.body.token',
          'req.body.secret',
          'req.body.apiKey',
          'req.body.accessToken',
          'req.body.refreshToken',
          'req.body.authorization',
          'req.body.cookie',
          'req.body.creditCard',
          'req.body.ssn',
          'req.body.socialSecurityNumber',

          // Query parameters
          'req.query.password',
          'req.query.token',
          'req.query.apiKey',
          'req.query.secret',

          // Response sensitive data
          'res.body.password',
          'res.body.token',
          'res.body.accessToken',
          'res.body.refreshToken',
          'res.body.secret',

          // Wildcard patterns for nested objects
          '*.password',
          '*.newPassword',
          '*.oldPassword',
          '*.token',
          '*.secret',
          '*.apiKey',
          '*.accessToken',
          '*.refreshToken',
          '*.authorization',
          '*.cookie',
          '*.creditCard',
          '*.ssn',
          '*.socialSecurityNumber',
        ],
        censor: '[REDACTED]',
        remove: true, // Completely remove sensitive fields in production
      },

      // Log level configuration
      level: process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug'),

      // Enhanced formatters
      formatters: {
        level: (label, number) => ({
          level: label,
          levelValue: number,
        }),
        log: (object) => {
          // Add consistent timestamp format
          return {
            ...object,
            '@timestamp': new Date().toISOString(),
          };
        },
      },

      // Base configuration
      base: {
        pid: process.pid,
        hostname: process.env.HOSTNAME || require('node:os').hostname(),
      },

      // Enable safe JSON serialization
      safe: true,

      // Custom error key
      errorKey: 'error',

      // Custom success key for structured logging
      messageKey: 'message',
    },
  });
};
