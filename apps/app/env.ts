import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

export const keys = () =>
  createEnv({
    shared: {
      NEXT_PUBLIC_BACKEND_URL: z.string().min(1),
      NODE_ENV: z.enum(['development', 'production']),
      VERCEL: z.string().min(1).optional(),
      ANALYZE: z.string().min(1).optional(),
    },
    server: {
      SESSION_SECRET_KEY: z.string().min(1).optional(),
      SENTRY_ORG: z.string().min(1).optional(),
      SENTRY_PROJECT: z.string().min(1).optional(),
      SENTRY_DSN: z.string().min(1).optional(),
    },
    client: {
      NEXT_PUBLIC_APP_URL: z.string().min(1).optional(),
      NEXT_PUBLIC_BACKEND_URL: z.string().min(1).optional(),
      NEXT_PUBLIC_GA_MEASUREMENT_ID: z.string().min(1).optional(),
      NEXT_PUBLIC_POSTHOG_KEY: z.string().min(1).optional(),
      NEXT_PUBLIC_POSTHOG_HOST: z.string().min(1).optional(),
    },
    runtimeEnv: {
      NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
      NEXT_PUBLIC_BACKEND_URL: process.env.NEXT_PUBLIC_BACKEND_URL,
      NEXT_PUBLIC_GA_MEASUREMENT_ID: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
      NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,
      NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      SESSION_SECRET_KEY: process.env.SESSION_SECRET_KEY,
      SENTRY_ORG: process.env.SENTRY_ORG,
      SENTRY_PROJECT: process.env.SENTRY_PROJECT,
      SENTRY_DSN: process.env.SENTRY_DSN,
      NODE_ENV: process.env.NODE_ENV,
      VERCEL: process.env.VERCEL,
      ANALYZE: process.env.ANALYZE,
    },
  });
