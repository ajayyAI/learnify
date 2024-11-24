import type { INestApplication } from "@nestjs/common";
import compression from "compression";
import cookieParser from "cookie-parser";
import { json, urlencoded } from "express";
import helmet from "helmet";
import { validationSchema } from "./config/validation.schema";

export const setupMiddleware = async (app: INestApplication) => {
  const config = validationSchema.parse(process.env);

  // Body parsers
  app.use(json({ limit: "10mb" }));
  app.use(urlencoded({ extended: true, limit: "10mb" }));

  // Security middlewares
  app.use(
    helmet({
      contentSecurityPolicy: process.env.NODE_ENV === "production",
      crossOriginEmbedderPolicy: process.env.NODE_ENV === "production",
    }),
  );

  // Compression
  app.use(compression());

  // Cookie parser
  app.use(cookieParser());

  // CORS
  app.enableCors({
    origin:
      process.env.NODE_ENV === "production"
        ? config.CORS_ORIGINS?.split(",") || "*"
        : "*",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"],
    allowedHeaders: [
      "Authorization",
      "Content-Type",
      "Accept",
      "Origin",
      "X-Requested-With",
    ],
    credentials: true,
    maxAge: 86400, // 24 hours
  });

  return app;
};
