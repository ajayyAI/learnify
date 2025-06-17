import { z } from 'zod';

export const validationSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().default(3001),
  API_PREFIX: z.string().default('api'),
  API_VERSION: z.string().default('v1'),
  ENABLE_SWAGGER: z.coerce.boolean().default(true),
  CORS_ORIGINS: z.string().default(''),
  LOG_LEVEL: z.string().default('info'),
  SERVICE_NAME: z.string().default('LEARNIFY-API'),
  APP_VERSION: z.string().default('1.0.0'),
  HOSTNAME: z.string().default('learnify-api-server'),
  DATABASE_URL: z.string().url(),
  AWS_REGION: z.string(),
  AWS_ACCESS_KEY_ID: z.string(),
  AWS_SECRET_ACCESS_KEY: z.string(),
  AWS_PUBLIC_ASSET_BUCKET: z.string(),
  AWS_PRIVATE_ASSET_BUCKET: z.string(),
  CLOUDFRONT_DISTRIBUTION_URL: z.string().url(),
  CLOUDFRONT_KEY_PAIR_ID: z.string(),
  CLOUDFRONT_PRIVATE_KEY: z.string(),
  BACKEND_URL: z.string().url(),
  FRONTEND_URL: z.string().url('Frontend URL must be a valid URL'),
  GOOGLE_CLIENT_ID: z.string(),
  GOOGLE_CLIENT_SECRET: z.string(),
  GOOGLE_CALLBACK_URL: z
    .string()
    .url('Google callback URL must be a valid URL'),
  BETTER_AUTH_SECRET: z.string(),
  RESEND_API_KEY: z.string(),
  EMAIL_FROM: z.string(),

  MUX_TOKEN_ID: z.string(),
  MUX_TOKEN_SECRET: z.string(),
  MUX_WEBHOOK_SECRET: z.string(),
  MUX_SIGNING_KEY: z.string().optional(),
  MUX_SIGNING_KEY_SECRET: z.string().optional(),

  RAZORPAY_KEY_ID: z.string(),
  RAZORPAY_KEY_SECRET: z.string(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),

  ORGANIZATION_NAME: z.string().default('learnify.io'),
  BETTER_STACK_SOURCE_TOKEN: z
    .string()
    .min(1, 'Better Stack source token is required'),
  BETTER_STACK_ENDPOINT: z.string().min(1, 'Better Stack endpoint is required'),
});

export type Config = z.infer<typeof validationSchema>;
