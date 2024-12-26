import Image from 'next/image';
import type { ReactNode } from 'react';

import { createMetadata } from '@learnify/seo/metadata';
import type { Metadata } from 'next';
import Link from 'next/link';

const title = 'Account';
const description = 'Access and manage your Learnify account.';

export const metadata: Metadata = createMetadata({ title, description });

interface AuthLayoutProps {
  children: ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="container relative grid min-h-screen flex-col items-center justify-center lg:max-w-none lg:grid-cols-2 lg:px-0">
      <div className="relative hidden h-full flex-col bg-muted p-10 text-white lg:flex dark:border-r">
        <div className="absolute inset-0 bg-orange-900/90" />
        <div className="relative z-20 flex items-center font-medium text-lg">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/logo.svg"
              alt="Learnify Logo"
              width={40}
              height={40}
              className="mr-2"
            />
          </Link>
          <span className="font-semibold text-2xl">Learnify</span>
        </div>
        <div className="relative z-20 mt-auto">
          <blockquote className="space-y-2">
            <p className="text-lg">
              &ldquo;Learnify has transformed the way I learn and grow
              professionally. The platform&apos;s comprehensive courses and
              expert guidance have been invaluable.&rdquo;
            </p>
            <footer className="text-sm">Sofia Davis</footer>
          </blockquote>
        </div>
      </div>
      <div className="lg:p-8">
        <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
          {children}
        </div>
      </div>
    </div>
  );
}
