import 'server-only';
import { PUBLIC } from '@/lib/env/client';
import { PostHog } from 'posthog-node';

export const analytics = new PostHog(PUBLIC.POSTHOG_KEY || '', {
  host: PUBLIC.POSTHOG_HOST,
  flushAt: 1,
  flushInterval: 0,
});
