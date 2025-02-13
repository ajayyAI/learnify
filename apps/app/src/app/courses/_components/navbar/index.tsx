import { UserWidget } from '@/components/global/user-widget';
import { LearnifyLogo } from '@/icons/learnify-logo';
import Link from 'next/link';

export const Navbar = () => {
  return (
    <div className="top-0 z-50 rounded-b-lg bg-[#1A1A1D] py-3">
      <div className="container flex w-full items-center justify-between">
        <Link href="/">
          <div className="flex items-center gap-2">
            <LearnifyLogo />
            <p className="font-bold text-sm sm:text-2xl">learnify</p>
          </div>
        </Link>
        <UserWidget />
      </div>
    </div>
  );
};
