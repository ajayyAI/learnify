import { randomUUID } from "node:crypto";
import type { Request } from "express";
import { LoggerModule } from "nestjs-pino";

interface LoggerConfig {
  serviceName: string;
  environment: string;
}

export const createLogger = (config: LoggerConfig) => {
  return LoggerModule.forRoot({
    pinoHttp: {
      transport:
        process.env.NODE_ENV !== "production"
          ? { target: "pino-pretty" }
          : undefined,
      autoLogging: true,
      serializers: {
        req: (req: Request) => ({
          id: req.id,
          method: req.method,
          url: req.url,
          path: req.path,
          params: req.params,
          headers: req.headers,
          query: req.query,
          body: req.body,
        }),
      },
      genReqId: () => randomUUID(),
      customProps: () => ({
        context: "HTTP",
        service: config.serviceName,
        environment: config.environment,
      }),
      customLogLevel: (_, res, error) => {
        if (res.statusCode >= 400 || error) {
          return "error";
        }
        if (res.statusCode >= 300) {
          return "warn";
        }
        return "info";
      },
      customSuccessMessage: (req) =>
        `${req.method} ${req.url} completed successfully`,
      customErrorMessage: (req, res, error) =>
        `${req.method} ${req.url} failed with status ${res.statusCode}${
          error ? ` and error: ${error.message}` : ""
        }`,
      redact: {
        paths: [
          "req.headers.authorization",
          "req.headers.cookie",
          'req.headers["set-cookie"]',
          "req.body.password",
          "req.body.token",
        ],
        remove: true,
      },
      level: process.env.NODE_ENV !== "production" ? "debug" : "info",
      formatters: {
        level: (label) => ({ level: label }),
      },
    },
  });
};
