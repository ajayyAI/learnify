'use client';

import { GoogleAnalytics as GoogleAnalyticsComponent } from '@next/third-parties/google';

type GoogleAnalyticsProps = {
  readonly gaId: string;
};

export const GoogleAnalytics = ({ gaId }: GoogleAnalyticsProps) => (
  <GoogleAnalyticsComponent gaId={gaId} />
);
