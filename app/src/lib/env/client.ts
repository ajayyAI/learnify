import { env } from 'next-runtime-env';

export const PUBLIC = {
  APP_URL: env('NEXT_PUBLIC_APP_URL'),
  BACKEND_URL: env('NEXT_PUBLIC_BACKEND_URL'),
  GA_ID: env('NEXT_PUBLIC_GA_MEASUREMENT_ID'),
  POSTHOG_KEY: env('NEXT_PUBLIC_POSTHOG_KEY'),
  POSTHOG_HOST: env('NEXT_PUBLIC_POSTHOG_HOST'),
  RAZORPAY_KEY: env('NEXT_PUBLIC_RAZORPAY_KEY_ID'),
  UMANI: {
    WEBSITE_ID: env('NEXT_PUBLIC_UMAMI_WEBSITE_ID') || '',
    DOMAIN: env('NEXT_PUBLIC_UMAMI_DOMAIN') || '',
    HOST: env('NEXT_PUBLIC_UMAMI_HOST') || 'https://analytics.umami.is',
  },
} as const;
