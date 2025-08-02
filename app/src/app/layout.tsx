import './web.css';
import './globals.css';
import { UmamiAnalytics } from '@/lib/analytics/umami';
import { PUBLIC } from '@/lib/env/client';
import { fonts } from '@/lib/fonts';
import { createMetadata } from '@/lib/seo/metadata';
import { cn } from '@/lib/utils';
import { AuthModalProvider } from '@/providers/auth-modal-provider';
import { DesignSystemProvider } from '@/providers/design-system-provider';
import { ReactQueryProvider } from '@/providers/react-query';
import { SessionExpiryProvider } from '@/providers/session-expiry-provider';
import { SessionProvider } from '@/providers/session-provider';
import type { Metadata } from 'next';
import { PublicEnvScript } from 'next-runtime-env';
import Script from 'next/script';
import type { ReactNode } from 'react';

type RootLayoutProperties = {
  readonly children: ReactNode;
};

const meta = {
  title: 'AI-Powered Learning Platform',
  description:
    'Learn and grow with expert-led AI-powered courses to upskill and future-proof your career. Start building skills that pay.',
  metadataBase: new URL(PUBLIC.APP_URL || 'http://localhost:3002'),
};

export const metadata: Metadata = createMetadata(meta);

export default function RootLayout({ children }: RootLayoutProperties) {
  return (
    <html
      lang="en"
      className={cn(fonts, 'scroll-smooth')}
      suppressHydrationWarning
    >
      <head>
        <PublicEnvScript />
        <UmamiAnalytics />
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js"
          strategy="beforeInteractive"
          async
          defer
        />
      </head>
      <body>
        <SessionProvider>
          <SessionExpiryProvider>
            <AuthModalProvider>
              <DesignSystemProvider>
                <ReactQueryProvider>{children}</ReactQueryProvider>
              </DesignSystemProvider>
            </AuthModalProvider>
          </SessionExpiryProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
