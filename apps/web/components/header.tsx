'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import { Menu, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

export const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const routes = [
    { name: 'Home', path: '/' },
    { name: 'Courses', path: '/courses' },
    { name: 'About', path: '/about' },
  ];

  return (
    <>
      {/* Desktop Navigation */}
      <nav className="-translate-x-1/2 fixed left-1/2 z-50 mt-4 hidden rounded-full border bg-white/10 p-2 px-8 shadow-lg backdrop-blur-lg sm:flex sm:h-[54px] sm:w-[95%] sm:items-center sm:justify-between md:w-4/5 lg:w-3/5">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/logo.svg" alt="Logo" width={30} height={30} />
          <span className="font-semibold text-xl">Learnify</span>
        </Link>

        <div className="flex items-center gap-8">
          <div className="flex items-center gap-6">
            {routes.map((route) => (
              <Link
                key={route.path}
                href={route.path}
                className="font-medium text-sm transition-colors hover:text-primary"
              >
                {route.name}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Button
              asChild
              variant="ghost"
              className={cn(
                'rounded-full font-medium',
                'hover:bg-white/10 hover:text-primary',
                'focus-visible:ring-primary'
              )}
            >
              <Link href="/signin">Log in</Link>
            </Button>

            <Button
              asChild
              className={cn(
                'rounded-full bg-primary font-medium',
                'hover:bg-primary/90',
                'focus-visible:ring-primary'
              )}
            >
              <Link href="/signup">Sign up</Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation */}
      <nav
        className={cn(
          'fixed top-0 left-0 z-50 w-full border-b bg-white/10 backdrop-blur-lg sm:hidden',
          isMenuOpen ? 'rounded-b-2xl' : 'rounded-b-none'
        )}
      >
        <div className="flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/logo.svg" alt="Logo" width={30} height={30} />
            <span className="font-semibold">Learnify</span>
          </Link>

          <Button
            variant="ghost"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className={cn(
              'h-10 w-10 rounded-lg p-0',
              'hover:bg-white/10',
              'focus-visible:ring-primary'
            )}
            aria-label="Toggle menu"
          >
            {isMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </Button>
        </div>

        {/* Mobile Menu */}
        <div
          className={cn(
            'overflow-hidden transition-all duration-300 ease-in-out',
            isMenuOpen ? 'max-h-screen' : 'max-h-0'
          )}
        >
          <div className="space-y-1 p-4">
            {routes.map((route) => (
              <Link
                key={route.path}
                href={route.path}
                className="block rounded-lg px-4 py-2.5 text-center font-medium text-sm transition-colors hover:bg-white/10"
                onClick={() => setIsMenuOpen(false)}
              >
                {route.name}
              </Link>
            ))}
            <div className="mt-4 flex flex-col gap-2">
              <Button
                asChild
                variant="ghost"
                className="w-full justify-center rounded-lg bg-white/5 font-medium hover:bg-white/10"
              >
                <Link href="/signin">Log in</Link>
              </Button>
              <Button
                asChild
                className="w-full justify-center rounded-lg bg-primary font-medium hover:bg-primary/90"
              >
                <Link href="/signup">Sign up</Link>
              </Button>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
};
