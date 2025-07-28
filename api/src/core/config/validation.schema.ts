import { z } from 'zod';

const apiKeyRegex = /^[A-Za-z0-9_-]{20,}$/;

const validateSecretStrength = (secret: string) => {
  if (secret.length < 32) {
    throw new Error('Secret must be at least 32 characters long for security');
  }
  return secret;
};

const validateCorsOrigins = (origins: string) => {
  if (!origins) return '';

  const originList = origins.split(',').map((o) => o.trim());
  for (const origin of originList) {
    if (origin === '*') {
      continue;
    }
    try {
      new URL(origin);
    } catch {
      throw new Error(`Invalid CORS origin: ${origin}`);
    }
  }
  return origins;
};

export const validationSchema = z.object({
  // Environment and Basic Config
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().min(1).max(65535).default(3001),
  API_PREFIX: z
    .string()
    .regex(
      /^[a-z0-9-]+$/,
      'API prefix must be lowercase alphanumeric with dashes',
    )
    .default('api'),
  API_VERSION: z
    .string()
    .regex(/^v\d+$/, 'API version must be in format v1, v2, etc.')
    .default('v1'),

  // Security Configuration
  ENABLE_SWAGGER: z.coerce.boolean().default(true),
  CORS_ORIGINS: z.string().transform(validateCorsOrigins).default(''),
  LOG_LEVEL: z
    .enum(['error', 'warn', 'info', 'debug', 'trace'])
    .default('info'),

  // Application Identity
  SERVICE_NAME: z.string().min(1).default('LEARNIFY-API'),
  APP_VERSION: z
    .string()
    .regex(/^\d+\.\d+\.\d+$/, 'Version must be in semver format')
    .default('1.0.0'),
  HOSTNAME: z.string().min(1).default('learnify-api-server'),

  // Database - Critical Security
  DATABASE_URL: z
    .string()
    .url()
    .refine(
      (url) => {
        const parsed = new URL(url);
        // Ensure database URL has proper authentication
        if (!parsed.username || !parsed.password) {
          throw new Error('Database URL must include username and password');
        }
        // Recommend SSL for production
        if (
          process.env.NODE_ENV === 'production' &&
          !url.includes('sslmode=require')
        ) {
          // biome-ignore lint/suspicious/noConsole: <explanation>
          console.warn('⚠️  Database should use SSL in production');
        }
        return true;
      },
      { message: 'Database URL must include authentication credentials' },
    ),

  // Cloudflare R2 Security - Enhanced for 2025 Production Standards
  CLOUDFLARE_ACCOUNT_ID: z.string().min(32, 'Cloudflare Account ID invalid'),
  R2_ACCESS_KEY_ID: z.string().min(16, 'R2 Access Key ID too short'),
  R2_SECRET_ACCESS_KEY: z.string().min(32, 'R2 Secret Access Key too short'),

  R2_PUBLIC_ASSET_BUCKET: z
    .string()
    .min(3, 'Public bucket name too short')
    .refine((bucket) => !bucket.includes('private'), {
      message: 'Public bucket name should not contain "private"',
    }),
  R2_PRIVATE_ASSET_BUCKET: z
    .string()
    .min(3, 'Private bucket name too short')
    .refine(
      (bucket) => bucket.includes('private') || bucket.includes('secure'),
      {
        message:
          'Private bucket name should indicate security (e.g., include "private" or "secure")',
      },
    ),

  // PRODUCTION SECURITY: Custom domains are REQUIRED for production
  R2_PUBLIC_DOMAIN: z
    .string()
    .url('R2 Public domain must be a valid HTTPS URL')
    .refine((domain) => domain.startsWith('https://'), {
      message: 'R2 Public domain must use HTTPS',
    })
    .optional(),
  R2_PRIVATE_DOMAIN: z
    .string()
    .url('R2 Private domain must be a valid HTTPS URL')
    .refine((domain) => domain.startsWith('https://'), {
      message: 'R2 Private domain must use HTTPS',
    })
    .optional(),

  // Cloudflare Workers & Queues - Enhanced Security
  R2_QUEUE_WEBHOOK_SECRET: z
    .string()
    .min(40, 'Cloudflare API token too short for security'),
  R2_ASSET_EVENTS_QUEUE: z.string().min(1).default('asset-events'),

  // SECURITY: Add CloudFlare Access configuration for private buckets
  // CLOUDFLARE_ACCESS_ENABLED: z.coerce.boolean().default(false),
  // CLOUDFLARE_ACCESS_DOMAIN: z.string().optional(),

  // Application URLs - Security Critical
  BACKEND_URL: z.string().url(),
  FRONTEND_URL: z.string().url('Frontend URL must be a valid URL'),

  // OAuth Security
  GOOGLE_CLIENT_ID: z.string().min(50, 'Google Client ID seems invalid'),
  GOOGLE_CLIENT_SECRET: z.string().min(20, 'Google Client Secret too short'),
  GOOGLE_CALLBACK_URL: z
    .string()
    .url('Google callback URL must be a valid URL'),

  // Authentication Security - Critical
  BETTER_AUTH_SECRET: z.string().transform(validateSecretStrength),

  // Email Security
  RESEND_API_KEY: z
    .string()
    .regex(apiKeyRegex, 'Invalid Resend API key format'),
  EMAIL_FROM: z.string(),

  // MUX Security
  MUX_TOKEN_ID: z.string().min(1),
  MUX_TOKEN_SECRET: z.string().min(20, 'MUX token secret too short'),
  MUX_WEBHOOK_SECRET: z.string().min(16, 'MUX webhook secret too short'),
  MUX_SIGNING_KEY: z.string().optional(),
  MUX_SIGNING_KEY_SECRET: z.string().optional(),

  // Payment Security - Critical
  RAZORPAY_KEY_ID: z.string().min(1),
  RAZORPAY_KEY_SECRET: z.string().min(20, 'Razorpay secret too short'),
  RAZORPAY_WEBHOOK_SECRET: z
    .string()
    .min(16, 'Razorpay webhook secret too short')
    .optional(),

  // Organization
  ORGANIZATION_NAME: z.string().min(1).default('learnify.io'),

  // Logging and Monitoring Security
  BETTER_STACK_SOURCE_TOKEN: z
    .string()
    .min(6, 'Better Stack source token is too short for security'),
  BETTER_STACK_ENDPOINT: z
    .string()
    .url('Better Stack endpoint must be a valid URL'),

  // Rate Limiting (for future use)
  RATE_LIMIT_WINDOW_MS: z.coerce.number().min(1000).default(900000), // 15 minutes
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().min(1).default(100),
});

export type Config = z.infer<typeof validationSchema>;
