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
  DATABASE_CONNECTION_LIMIT: z.coerce.number().default(10),
  AWS_REGION: z.string(),
  AWS_ACCESS_KEY_ID: z.string(),
  AWS_SECRET_ACCESS_KEY: z.string(),
  AWS_PUBLIC_ASSET_BUCKET: z.string(),
  AWS_PRIVATE_ASSET_BUCKET: z.string(),
  CLOUDFRONT_DISTRIBUTION_URL: z.string().url(),
  CLOUDFRONT_KEY_PAIR_ID: z.string(),
  CLOUDFRONT_PRIVATE_KEY: z.string(),
  APP_URL: z.string().url(),
  FRONTEND_URL: z.string().url("Frontend URL must be a valid URL"),
  GOOGLE_CLIENT_ID: z.string(),
  GOOGLE_CLIENT_SECRET: z.string(),
  BETTER_AUTH_SECRET: z.string(),
  RESEND_API_KEY: z.string(),
  EMAIL_FROM: z.string(),
});

export type Config = z.infer<typeof validationSchema>;
