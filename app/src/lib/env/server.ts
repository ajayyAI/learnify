import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

if (typeof window !== 'undefined') {
  throw new Error('env/server.ts must never run in the browser');
}

export const SERVER = createEnv({
  server: {
    SESSION_SECRET_KEY: z.string().min(1),
    SENTRY_ORG: z.string().optional(),
    SENTRY_PROJECT: z.string().optional(),
    SENTRY_DSN: z.string().optional(),
    SENTRY_SUPPRESS_TURBOPACK_WARNING: z.string().optional(),
    NODE_ENV: z.enum(['development', 'production', 'test']),
    VERCEL: z.string().optional(),
    ANALYZE: z.string().optional(),
  },

  experimental__runtimeEnv: process.env,

  skipValidation: !!process.env.SKIP_ENV_VALIDATIONS,
});
