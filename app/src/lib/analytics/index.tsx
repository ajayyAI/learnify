'use client';

import { PUBLIC } from '@/lib/env/client';
import type { ReactNode } from 'react';
import { PostHogProvider } from './client';
import { GoogleAnalytics } from './google';

type AnalyticsProviderProps = {
  readonly children: ReactNode;
};

export const AnalyticsProvider = ({ children }: AnalyticsProviderProps) => (
  <PostHogProvider>
    {children}
    {PUBLIC.GA_ID && <GoogleAnalytics gaId={PUBLIC.GA_ID} />}
  </PostHogProvider>
);
