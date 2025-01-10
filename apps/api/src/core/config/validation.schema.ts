import { z } from "zod";

export const validationSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().default(3001),
  API_PREFIX: z.string().default("api"),
  API_VERSION: z.string().default("v1"),
  ENABLE_SWAGGER: z.coerce.boolean().optional(),
  CORS_ORIGINS: z.string().optional(),
  DATABASE_URL: z.string().url(),

  // AWS Configuration
  AWS_REGION: z.string(),
  AWS_ACCESS_KEY_ID: z.string(),
  AWS_SECRET_ACCESS_KEY: z.string(),
  AWS_SES_FROM_EMAIL: z.string().email(),
  AWS_PUBLIC_ASSET_BUCKET: z.string(),
  AWS_PRIVATE_ASSET_BUCKET: z.string(),
  CLOUDFRONT_DISTRIBUTION_URL: z.string().url(),
  CLOUDFRONT_KEY_PAIR_ID: z.string(),
  CLOUDFRONT_PRIVATE_KEY: z.string(),

  APP_URL: z.string().url(),

  // JWT Configuration
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, "Access token secret should be at least 32 characters"),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, "Refresh token secret should be at least 32 characters"),
  JWT_ACCESS_EXPIRY: z
    .string()
    .regex(
      /^\d+[mhd]$/,
      "Access token expiry must be in format: 15m, 24h, or 7d",
    )
    .default("15m"),
  JWT_REFRESH_EXPIRY: z
    .string()
    .regex(
      /^\d+[mhd]$/,
      "Refresh token expiry must be in format: 15m, 24h, or 7d",
    )
    .default("7d"),

  // OAuth Configuration
  GOOGLE_CLIENT_ID: z.string(),
  GOOGLE_CLIENT_SECRET: z.string(),
  FRONTEND_URL: z.string().url("Frontend URL must be a valid URL"),
});

export type Config = z.infer<typeof validationSchema>;
