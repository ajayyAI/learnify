import { createMetadata } from '@learnify/seo/metadata';
import type { Metadata } from 'next';

export const metadata: Metadata = createMetadata({
  title: 'Authentication',
  description: 'Sign in or create your learnify account',
  openGraph: {
    images: [
      {
        url: '/og-image-1.png',
        width: 1200,
        height: 630,
        alt: 'learnify Authentication',
      },
    ],
  },
});

import BackdropGradient from '@/components/global/backdrop-gradient';
import ProgressiveImage from '@/components/global/progressive-image';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import type * as React from 'react';

type Props = {
  children: React.ReactNode;
};

const AuthLayout = ({ children }: Props) => {
  return (
    <div className="flex h-screen w-full overflow-hidden">
      <div className="relative hidden h-full w-1/2 p-8 md:block ">
        <ProgressiveImage
          src="/auth-banner.jpg"
          alt="Learnify"
          fillContainer
          priority
          quality={90}
          sizes="(min-width: 768px) 50vw, 100vw"
          containerClassName="rounded-3xl overflow-hidden shadow-md pointer-events-none"
        />
        <p className="pointer-events-none absolute inset-x-0 bottom-32 z-20 text-center text-2xl text-white drop-shadow-lg md:text-3xl lg:text-5xl">
          Learn. Grow. Succeed.
        </p>
      </div>

      <div className="relative flex h-full w-full items-center justify-center p-3 md:w-1/2">
        <Link
          href="/"
          className="absolute top-8 left-4 z-10 h-10 w-auto cursor-pointer sm:hidden"
        >
          <Button
            variant="default"
            className="flex items-center gap-1 border bg-white/5 text-white backdrop-blur-xl transition-all duration-300 hover:bg-white/10"
          >
            <ChevronLeft className="h-5 w-5" /> Home
          </Button>
        </Link>
        <div className="flex w-full flex-col items-center py-24">
          <BackdropGradient
            className="md:-top-20 -top-50 h-4/6 w-10/12 opacity-40 sm:h-3/6 sm:w-8/12"
            container="flex flex-col items-center"
          >
            <Card className="w-full xs:w-full max-w-md border p-10 md:border-none">
              <div className="scale-110 transform">{children}</div>
            </Card>
          </BackdropGradient>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
