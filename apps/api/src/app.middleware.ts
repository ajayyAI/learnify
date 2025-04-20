import { INestApplication } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { toNodeHandler } from "better-auth/node";
import compression from "compression";
import cookieParser from "cookie-parser";
import { json, urlencoded } from "express";
import helmet from "helmet";
import type { Config } from "./core/config/validation.schema";
import { AuthService } from "./features/auth/auth.service";

export const setupMiddleware = (app: INestApplication) => {
  const configService = app.get(ConfigService) as ConfigService<Config>;

  // Security middlewares
  app.use(
    helmet({
      contentSecurityPolicy: configService.get("NODE_ENV") === "production",
      crossOriginEmbedderPolicy: configService.get("NODE_ENV") === "production",
    }),
  );

  // Compression
  app.use(compression());

  // Cookie parser
  app.use(cookieParser());

  // CORS
  const corsOrigins = configService.get("CORS_ORIGINS")?.split(",") || [
    configService.get("APP_URL"),
  ];
  app.enableCors({
    origin:
      configService.get("NODE_ENV") === "production"
        ? corsOrigins
        : ["http://localhost:3000", "http://localhost:3005"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
    allowedHeaders: [
      "Authorization",
      "Content-Type",
      "Accept",
      "Origin",
      "X-Requested-With",
    ],
  });

  // Better-auth handler
  const expressApp = app.getHttpAdapter().getInstance();
  const authService = app.get(AuthService);
  expressApp.all("/api/auth/*", toNodeHandler(authService.auth));

  // Body parsers
  app.use(json({ limit: "10mb" }));
  app.use(urlencoded({ extended: true, limit: "10mb" }));

  return app;
};
