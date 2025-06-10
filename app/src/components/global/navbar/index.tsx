'use client';

import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { LANDING_PAGE_MENU } from '@/constants/menus';
import { useSession } from '@/hooks/session';
import { LearnifyLogo } from '@/icons';
import { cn } from '@/lib/utils';
import { BookOpen } from 'lucide-react';
import { MenuIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { UserWidget } from '../user-widget';
import PillTabs from './pill-tabs';

const Navbar = ({ showMenu = true }: { showMenu?: boolean }) => {
  const { user } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const lastScrollY = useRef(0);
  const ticking = useRef(false);

  const updateScrollState = useCallback(() => {
    const scrollY = window.scrollY;

    // Only update if scroll position actually changed significantly
    if (Math.abs(scrollY - lastScrollY.current) < 5) {
      ticking.current = false;
      return;
    }

    const shouldBeScrolled = scrollY > 20;

    // Only update state if it actually changed
    setIsScrolled((prev) => {
      if (prev !== shouldBeScrolled) {
        return shouldBeScrolled;
      }
      return prev;
    });

    lastScrollY.current = scrollY;
    ticking.current = false;
  }, []);

  const handleScroll = useCallback(() => {
    if (!ticking.current) {
      requestAnimationFrame(updateScrollState);
      ticking.current = true;
    }
  }, [updateScrollState]);

  useEffect(() => {
    // Check initial scroll position
    const initialScrollY = window.scrollY;
    if (initialScrollY > 20) {
      setIsScrolled(true);
    }

    // Use passive listener for better performance
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [handleScroll]);

  return (
    <nav
      className={cn(
        'sticky top-0 z-50 transition-all duration-300 ease-out will-change-transform',
        isScrolled
          ? 'border-border/40 border-b bg-background/65 shadow-sm backdrop-blur-md'
          : 'bg-transparent'
      )}
    >
      <div className="mx-auto grid max-w-7xl grid-cols-[auto_1fr_auto] items-center px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="col-start-1 flex flex-shrink-0 items-center">
          <LearnifyLogo />
          <span className="ml-2 font-bold text-white text-xl">learnify</span>
        </Link>
        {showMenu && (
          <div className="col-start-2 hidden justify-center lg:flex">
            <PillTabs
              tabs={LANDING_PAGE_MENU.map(({ path, label }) => ({
                id: path,
                label,
              }))}
              defaultActiveId={pathname}
              onTabChange={(id) => router.push(id)}
            />
          </div>
        )}
        <div className="col-start-3 flex flex-shrink-0 items-center gap-4">
          {user ? (
            <>
              <Link href="/enrolled-courses">
                <Button
                  variant="outline"
                  className={cn(
                    'relative rounded-full px-4 py-2 font-medium text-sm transition',
                    'bg-background hover:bg-background/80',
                    pathname === '/enrolled-courses'
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <BookOpen className="h-4 w-4 md:mr-2" />
                  <span className="hidden md:inline">My Learning</span>
                </Button>
              </Link>
              <UserWidget />
            </>
          ) : (
            <Link href="/sign-in">
              <Button
                variant="outline"
                className="rounded-md border-themeGray bg-themeBlack px-3 py-2 font-medium text-sm text-white transition-colors duration-150 ease-in-out hover:bg-themeGray"
              >
                Login
              </Button>
            </Link>
          )}
          <div className="lg:hidden">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  className="p-2"
                  onClick={() => setMobileOpen(true)}
                >
                  <MenuIcon size={24} />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="top"
                className="slide-in-from-top fixed inset-x-0 top-0 z-50 animate-in rounded-b-lg border border-gray-700 bg-themeBlack bg-opacity-95 p-6 shadow-xl backdrop-blur-lg duration-200 ease-out"
              >
                <SheetTitle className="sr-only">Mobile navigation</SheetTitle>
                <SheetDescription className="sr-only">
                  Navigate the site
                </SheetDescription>
                <div className="mb-4 ml-2">
                  <LearnifyLogo className="h-12 w-auto text-white" />
                </div>
                <nav className="flex flex-col items-start gap-1">
                  {LANDING_PAGE_MENU.map(({ path, label }) => (
                    <Link
                      key={path}
                      href={path}
                      className={cn(
                        'relative rounded-full px-4 py-2 font-medium text-sm',
                        pathname === path
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                      onClick={() => setMobileOpen(false)}
                    >
                      {label}
                    </Link>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
