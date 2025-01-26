'use client';

import { useSession } from '@/hooks/use-session';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@learnify/design-system/components/ui/dropdown-menu';
import { cn } from '@learnify/design-system/lib/utils';
import { LogOut, Menu, User, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';

export const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { session, isLoading, signOut } = useSession();

  const routes = useMemo(
    () => [
      { name: 'Home', path: '/' },
      { name: 'Courses', path: '/courses' },
      { name: 'Contact', path: '/contact' },
      { name: 'About', path: '/about' },
    ],
    []
  );

  const handleSignOut = useCallback(async () => {
    try {
      await signOut();
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Failed to sign out:', error);
    }
  }, [signOut]);

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
  }, []);

  const toggleMenu = useCallback(() => {
    setIsMenuOpen((prev) => !prev);
  }, []);

  const renderAuthButtons = useCallback(() => {
    if (isLoading) {
      return <div className="h-8 w-8 animate-pulse rounded-full bg-white/10" />;
    }

    if (session?.user) {
      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className={cn(
                'h-8 w-8 rounded-full p-0',
                'hover:bg-white/10',
                'focus-visible:ring-primary'
              )}
            >
              <User className="h-5 w-5" />
              <span className="sr-only">Open user menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <div className="flex items-center justify-start gap-2 p-2">
              <div className="flex flex-col space-y-1">
                <p className="font-medium text-sm">{session.user.name}</p>
              </div>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="cursor-pointer text-destructive text-red-500 focus:text-red-400"
              onClick={handleSignOut}
            >
              <LogOut className="mr-2 h-4 w-4" />
              <span>Sign out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    }

    return (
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
    );
  }, [isLoading, session, handleSignOut]);

  return (
    <>
      {/* Desktop Navigation */}
      <nav className="-translate-x-1/2 fixed left-1/2 z-50 mt-4 hidden rounded-full border bg-white/10 p-2 px-8 shadow-lg backdrop-blur-lg sm:flex sm:h-[72px] sm:w-[95%] sm:items-center sm:justify-between md:w-4/5 lg:w-3/5">
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/logo.svg"
            alt="Logo"
            width={25}
            height={25}
            priority
            style={{ width: '25px', height: '25px' }}
          />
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

          {renderAuthButtons()}
        </div>
      </nav>

      {/* Mobile Navigation */}
      <nav
        className={cn(
          'fixed top-0 left-0 z-50 w-full sm:hidden',
          isMenuOpen
            ? 'rounded-b-2xl bg-white/10 backdrop-blur-lg'
            : 'rounded-b-none'
        )}
      >
        <div className="flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/logo.svg"
              alt="Logo"
              width={20}
              height={20}
              priority
              style={{ width: '20px', height: '20px' }}
            />
            <span className="font-semibold">Learnify</span>
          </Link>

          <div className="flex items-center gap-2">
            {session?.user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className={cn(
                      'h-8 w-8 rounded-full p-0',
                      'hover:bg-white/10',
                      'focus-visible:ring-primary'
                    )}
                  >
                    <User className="h-5 w-5" />
                    <span className="sr-only">Open user menu</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="flex items-center justify-start gap-2 p-2">
                    <div className="flex flex-col space-y-1">
                      <p className="font-medium text-sm">{session.user.name}</p>
                    </div>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="cursor-pointer text-destructive text-red-500 focus:text-red-400"
                    onClick={handleSignOut}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Sign out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <Button
              variant="ghost"
              onClick={toggleMenu}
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
                onClick={closeMenu}
              >
                {route.name}
              </Link>
            ))}
            {!session?.user && (
              <div className="mt-4 flex flex-col gap-2">
                <Button
                  asChild
                  variant="ghost"
                  className="w-full justify-center rounded-lg bg-white/5 font-medium hover:bg-white/10"
                >
                  <Link href="/signin" onClick={closeMenu}>
                    Log in
                  </Link>
                </Button>
                <Button
                  asChild
                  className="w-full justify-center rounded-lg bg-primary font-medium hover:bg-primary/90"
                >
                  <Link href="/signup" onClick={closeMenu}>
                    Sign up
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </nav>
    </>
  );
};
