'use client';

import { PUBLIC } from '@/lib/env/client';
import Script from 'next/script';

/**
 * UmamiAnalytics component for integrating Umami analytics into the application.
 * It only renders the tracking script if the website ID is provided.
 */
export function UmamiAnalytics() {
  const { UMANI } = PUBLIC;

  if (!UMANI.WEBSITE_ID) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.warn(
      'Umami Analytics: No website ID provided. Analytics will not be loaded.'
    );
    return null;
  }

  return (
    <Script
      async
      data-website-id={UMANI.WEBSITE_ID}
      data-domains={UMANI.DOMAIN || undefined}
      data-host={UMANI.HOST}
      src={`${UMANI.HOST}/script.js`}
      strategy="afterInteractive"
    />
  );
}
