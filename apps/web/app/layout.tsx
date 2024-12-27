import '@learnify/design-system/styles/globals.css';
import './styles/web.css';
import { SessionProvider } from '@/hooks/use-session';
import { DesignSystemProvider } from '@learnify/design-system';
import { fonts } from '@learnify/design-system/lib/fonts';
import type { ReactNode } from 'react';

type RootLayoutProperties = {
  readonly children: ReactNode;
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
