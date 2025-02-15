import '@learnify/design-system/styles/globals.css';
import './web.css';
import { SessionProvider } from '@/hooks/use-session';
import { DesignSystemProvider } from '@learnify/design-system';
import { fonts } from '@learnify/design-system/lib/fonts';
import { createMetadata } from '@learnify/seo/metadata';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

type RootLayoutProperties = {
  readonly children: ReactNode;
};

const meta = {
  title: 'Learnify',
  description: 'Learn and grow with Learnify',
};

export const metadata: Metadata = createMetadata(meta);

export default function RootLayout({ children }: RootLayoutProperties) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={fonts}>
        <DesignSystemProvider>
          <SessionProvider>{children}</SessionProvider>
        </DesignSystemProvider>
      </body>
    </html>
  );
}
