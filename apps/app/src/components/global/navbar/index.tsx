'use client';

import { LANDING_PAGE_MENU } from '@/constants/menus';
import { useSession } from '@/hooks/session';
import { LearnifyLogo } from '@/icons';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@learnify/design-system/components/ui/sheet';
import { cn } from '@learnify/design-system/lib/utils';
import { BookOpen } from 'lucide-react';
import { MenuIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { UserWidget } from '../user-widget';
import PillTabs from './pill-tabs';

const Navbar = ({ showMenu = true }: { showMenu?: boolean }) => {
  const { user } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50">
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
                    'rounded-md border bg-themeBlack px-3 py-2 font-medium text-sm text-white transition-colors duration-150 ease-in-out hover:bg-themeGray',
                    pathname === '/enrolled-courses' ? 'border-themeGray' : ''
                  )}
                >
                  <BookOpen className="h-4 w-4 md:hidden" />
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
