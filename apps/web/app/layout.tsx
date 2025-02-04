import '@learnify/design-system/styles/globals.css';
import './web.css';
import { SessionProvider } from '@/hooks/use-session';
import { DesignSystemProvider } from '@learnify/design-system';
import { fonts } from '@learnify/design-system/lib/fonts';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

type RootLayoutProperties = {
  readonly children: ReactNode;
};

export const metadata: Metadata = {
  title: {
    default: 'Learnify',
    template: '%s | Learnify',
  },
  description: 'Learn and grow with Learnify',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  ),
};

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
