'use client';

import Image from 'next/image';
import Link from 'next/link';

export const Header = () => {
  const _routes = [
    { name: 'Home', path: '/' },
    { name: 'Product', path: '/pricing' },
  ];

  return (
    <nav className="-translate-x-1/2 fixed left-1/2 z-50 mt-4 hidden h-[54px] w-3/5 items-center justify-around gap-2 rounded-full border bg-white/10 p-2 px-8 font-light shadow-lg backdrop-blur-lg sm:flex md:w-1/2 md:font-bold xl:w-2/5">
      <Link href="/" className="flex items-center gap-2">
        <Image src="/logo.svg" alt="Logo" width={30} height={30} />
        <span className="sr-only font-semibold">learnify</span>
      </Link>
    </nav>
  );
};
