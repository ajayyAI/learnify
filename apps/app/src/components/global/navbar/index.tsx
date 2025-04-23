'use client';

import GlassSheet from '@/components/global/glass-sheet';
import { useSession } from '@/hooks/session';
import { LearnifyLogo } from '@/icons';
import { Button } from '@learnify/design-system/components/ui/button';
import { MenuIcon } from 'lucide-react';
import Link from 'next/link';
import { UserWidget } from '../user-widget';
import Menu from './menu';

const Navbar = ({ showMenu = true }: { showMenu?: boolean }) => {
  const { user } = useSession();

  return (
    <nav className="sticky top-0 z-50">
      <div className="mx-auto grid max-w-7xl grid-cols-[auto_1fr_auto] items-center px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="col-start-1 flex flex-shrink-0 items-center">
          <LearnifyLogo />
          <span className="ml-2 font-bold text-white text-xl">learnify</span>
        </Link>
        <div className="col-start-2 flex justify-center">
          {showMenu && (
            <div className="hidden lg:flex lg:space-x-8">
              <Menu orientation="desktop" />
            </div>
          )}
        </div>
        <div className="col-start-3 flex flex-shrink-0 items-center gap-4">
          {user ? (
            <UserWidget />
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
            <GlassSheet
              triggerClass=""
              trigger={
                <Button variant="ghost" className="p-2">
                  <MenuIcon size={24} />
                </Button>
              }
              title="Mobile navigation"
              description="Navigate the site"
            >
              <Menu orientation="mobile" />
            </GlassSheet>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
