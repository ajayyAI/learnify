import './web.css';
import '@learnify/design-system/styles/globals.css';
import { AuthModalProvider } from '@/providers/auth-modal-provider';
import { ReactQueryProvider } from '@/providers/react-query';
import { SessionProvider } from '@/providers/session-provider';
import { DesignSystemProvider } from '@learnify/design-system';
import { fonts } from '@learnify/design-system/lib/fonts';
import { cn } from '@learnify/design-system/lib/utils';
import { createMetadata } from '@learnify/seo/metadata';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

type RootLayoutProperties = {
  readonly children: ReactNode;
};

const meta = {
  title: 'AI-Powered Learning Platform',
  description:
    'Learn and grow with expert-led AI-powered courses to upskill and future-proof your career. Start building skills that pay.',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  ),
};

export const metadata: Metadata = createMetadata(meta);

export default function RootLayout({ children }: RootLayoutProperties) {
  return (
    <html
      lang="en"
      className={cn(fonts, 'scroll-smooth')}
      suppressHydrationWarning
    >
      <body>
        <AuthModalProvider>
          <DesignSystemProvider>
            <ReactQueryProvider>
              <SessionProvider>{children}</SessionProvider>
            </ReactQueryProvider>
          </DesignSystemProvider>
        </AuthModalProvider>
      </body>
    </html>
  );
}
