import GlassSheet from '@/components/global/glass-sheet';
import { Logout, LearnifyLogo } from '@/icons';
import { Button } from '@learnify/design-system/components/ui/button';
import { MenuIcon } from 'lucide-react';
import Link from 'next/link';
import Menu from './menu';

const Navbar = () => {
  return (
    <div className="container sticky top-0 z-50 flex w-full items-center justify-between py-5">
      <Link href="/">
        <div className="flex items-center gap-2">
          <LearnifyLogo />
          <p className="hidden font-bold text-sm sm:block sm:text-2xl">
            learnify
          </p>
        </div>
      </Link>
      <Menu orientation="desktop" />
      <div className="flex sm:gap-2">
        <Link href="/sign-in">
          <Button
            variant="outline"
            className="flex gap-2 rounded-2xl border-themeGray bg-themeBlack hover:bg-themeGray"
          >
            <Logout />
            Login
          </Button>
        </Link>
        <GlassSheet
          triggerClass="lg:hidden"
          trigger={
            <Button variant="ghost" className="hover:bg-transparent">
              <MenuIcon size={30} />
            </Button>
          }
          title="Mobile Navigation Menu"
          description="Use this menu to navigate the site."
        >
          <Menu orientation="mobile" />
        </GlassSheet>
      </div>
    </div>
  );
};

export default Navbar;
