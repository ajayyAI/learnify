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

export const createLoggerModule = (cfg: LoggerConfig) => {
  const isProd = process.env.NODE_ENV === 'production';

  const transport = isProd
    ? {
        target: '@logtail/pino',
        options: {
          sourceToken: process.env.BETTER_STACK_SOURCE_TOKEN,
          ...(process.env.BETTER_STACK_ENDPOINT && {
            options: { endpoint: process.env.BETTER_STACK_ENDPOINT },
          }),
        },
      }
    : {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'yyyy-mm-dd HH:MM:ss',
          ignore: 'pid,hostname,context,service,environment',
        },
      };

  return LoggerModule.forRoot({
    pinoHttp: {
      /* hand the CONFIG object to Pino */
      transport,

      /* ---------- unchanged logic below ---------- */
      autoLogging: {
        ignore: (req) =>
          ['/health', '/metrics', '/ping', '/favicon.ico'].some((p) =>
            req.url?.includes(p),
          ),
      },

      serializers: {
        req: (req: ExpressRequest) => {
          const json =
            req.headers['content-type']?.includes('application/json');
          const base = {
            id: req.id,
            method: req.method,
            url: req.url,
            path: req.path,
            params: req.params,
            query: req.query,
            userAgent: req.headers['user-agent'],
            ip: req.ip || req.socket?.remoteAddress,
          };
          return !isProd || json ? { ...base, body: req.body } : base;
        },
        res: (res: ServerResponse) => {
          const express = (r: ServerResponse): r is ExpressResponse =>
            typeof (r as ExpressResponse).get === 'function';
          const get = (n: string) =>
            // biome-ignore lint/suspicious/noExplicitAny: <explanation>
            express(res) ? res.get(n) : (res as any).getHeader?.(n);
          return {
            statusCode: res.statusCode,
            headers: {
              'content-type': get('content-type'),
              'content-length': get('content-length'),
            },
          };
        },
        err: (err) => ({
          type: err.constructor.name,
          message: err.message,
          stack: isProd ? undefined : err.stack,
          code: err.code,
          statusCode: err.statusCode,
        }),
      },

      genReqId: (req) => req.headers['x-request-id'] || randomUUID(),

      customProps: (req) => ({
        context: 'HTTP',
        service: cfg.serviceName,
        environment: cfg.environment,
        version: cfg.version || process.env.APP_VERSION || '1.0.0',
        timestamp: new Date().toISOString(),
        ...(req && {
          traceId: req.headers['x-trace-id'],
          correlationId: req.headers['x-correlation-id'],
        }),
      }),

      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400 && res.statusCode < 500) return 'warn';
        if (res.statusCode >= 300) return 'info';
        return 'info';
      },

      customSuccessMessage: (req, res) =>
        `${req.method} ${req.url} → ${res.statusCode}`,
      customErrorMessage: (req, res, err) =>
        `${req.method} ${req.url} → ${res.statusCode}${err ? ` – ${err.message}` : ''}`,

      /* Redaction list trimmed for brevity */
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'req.body.password',
          'req.body.token',
          'req.body.secret',
          'req.body.apiKey',
          'req.body.accessToken',
          'req.body.refreshToken',
          '*.password',
          '*.token',
          '*.secret',
          '*.apiKey',
          '*.accessToken',
          '*.refreshToken',
          'req.query.token',
          'req.query.apiKey',
          'req.query.password',
        ],
        censor: '[REDACTED]',
        remove: true,
      },

      /* **DO NOT** override the numeric level field */
      formatters: {
        log: (o) => ({ ...o, '@timestamp': new Date().toISOString() }),
      },

      /* readable label without clobbering the numeric level */
      mixin(_ctx, lvl) {
        return {
          level_label: pino.levels.labels[lvl],
          ...(isProd && { environment: cfg.environment }),
        };
      },

      level: process.env.LOG_LEVEL ?? (isProd ? 'info' : 'debug'),

      base: {
        pid: process.pid,
        hostname: process.env.HOSTNAME || require('node:os').hostname(),
        service: cfg.serviceName,
      },

      safe: true,
      errorKey: 'error',
      messageKey: 'message',
    },
  });
};
