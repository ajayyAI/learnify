import '@learnify/design-system/styles/globals.css';
import './styles/web.css';
import { DesignSystemProvider } from '@learnify/design-system';
import { fonts } from '@learnify/design-system/lib/fonts';
import { SessionProvider } from '@/hooks/use-session';
import type { ReactNode } from 'react';

type RootLayoutProperties = {
  readonly children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProperties) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={fonts}>
        <DesignSystemProvider>
          <SessionProvider>
            {children}
          </SessionProvider>
        </DesignSystemProvider>
      </body>
    </html>
  );
}
