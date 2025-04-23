'use client';

import { LEARNIFY_CONSTANTS } from '@/constants';
import { useNavigation } from '@/hooks/navigation';
import { Card, CardContent } from '@learnify/design-system/components/ui/card';
import { cn } from '@learnify/design-system/lib/utils';
import Link from 'next/link';

type MenuProps = { orientation: 'mobile' | 'desktop' };

export default function Menu({ orientation }: MenuProps) {
  const { section } = useNavigation();

  switch (orientation) {
    case 'desktop':
      return (
        <Card className="backdrop--blur__safari hidden items-center justify-center rounded-xl border-themeGray bg-themeGray bg-opacity-60 bg-clip-padding p-1 backdrop-blur-2xl backdrop-filter lg:flex">
          <CardContent className="flex items-center justify-center gap-2 p-0">
            {LEARNIFY_CONSTANTS.landingPageMenu.map((item, index) => (
              <Link
                key={index}
                href={item.path}
                className={cn(
                  'cursor-pointer rounded-lg px-4 py-2 transition-colors duration-200 ease-in-out',
                  section === item.path
                    ? 'bg-[#27272A] text-white'
                    : 'text-white hover:bg-[#323235]'
                )}
                aria-current={section === item.path ? 'page' : undefined}
              >
                {item.label}
              </Link>
            ))}
          </CardContent>
        </Card>
      );

    case 'mobile':
      return (
        <div className="mt-10 flex flex-col space-y-2">
          {LEARNIFY_CONSTANTS.landingPageMenu.map((item, index) => (
            <Link
              key={index}
              href={item.path}
              className={cn(
                'block cursor-pointer rounded-lg px-4 py-2 text-center transition-colors duration-200 ease-in-out',
                section === item.path
                  ? 'bg-[#27272A] text-white'
                  : 'text-white hover:bg-[#323235]'
              )}
              aria-current={section === item.path ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </div>
      );

    default:
      return null;
  }
}
