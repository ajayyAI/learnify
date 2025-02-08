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
    <div className="min-h-screen">
      {/* Left panel - visible only on large screens */}
      <div className="fixed top-0 bottom-0 left-0 hidden w-1/2 bg-muted p-10 text-white lg:flex lg:flex-col lg:justify-between dark:border-r">
        <div className="absolute inset-0 bg-orange-900/90" />
        <div className="relative z-20 flex items-center font-medium text-lg">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/logo.svg"
              alt="Learnify Logo"
              width={40}
              height={40}
              priority
              style={{ width: '40px', height: '40px' }}
              className="mr-2"
            />
            <span className="font-semibold text-2xl">Learnify</span>
          </Link>
        </div>
        <div className="relative z-20">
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

      {/* Main content */}
      <div className="flex min-h-screen flex-col lg:pl-[50%]">
        {/* Logo for small screens - matches header style */}
        <div className="flex h-16 items-center px-4 lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/logo.svg"
              alt="Learnify Logo"
              width={30}
              height={30}
              priority
              style={{ width: '30px', height: '30px' }}
            />
          </Link>
        </div>

        {/* Form container */}
        <div className="flex flex-1 items-center justify-center px-4">
          <div className="w-full max-w-[350px]">{children}</div>
        </div>
      </div>
    </div>
  );
}
