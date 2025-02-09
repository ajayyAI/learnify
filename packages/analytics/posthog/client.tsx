'use client';

import posthogRaw, { type PostHog } from 'posthog-js';
import { PostHogProvider as PostHogProviderRaw } from 'posthog-js/react';
import type { ReactNode } from 'react';

type PostHogProviderProps = {
  readonly children: ReactNode;
};

let posthogInstance: PostHog | null = null;

const initializeAnalytics = () => {
  if (typeof window === 'undefined') return null;
  if (!posthogInstance) {
    posthogInstance = posthogRaw.init(
      process.env.NEXT_PUBLIC_POSTHOG_KEY || '',
      {
        api_host: '/ingest',
        ui_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
        person_profiles: 'identified_only',
        capture_pageview: false,
        capture_pageleave: true,
      }
    );
  }
  return posthogInstance;
};

export const analytics = initializeAnalytics() as PostHog;

export const PostHogProvider = ({ children }: PostHogProviderProps) => (
  // biome-ignore lint/style/noNonNullAssertion: <explanation>
  <PostHogProviderRaw client={initializeAnalytics()!}>
    {children}
  </PostHogProviderRaw>
);
