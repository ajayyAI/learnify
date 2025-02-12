'use client';

import { LEARNIFY_CONSTANTS } from '@/constants';
import { useNavigation } from '@/hooks/navigation';
import { Card, CardContent } from '@learnify/design-system/components/ui/card';
import { cn } from '@learnify/design-system/lib/utils';
import Link from 'next/link';

type MenuProps = {
  orientation: 'mobile' | 'desktop';
};

const Menu = ({ orientation }: MenuProps) => {
  const { section, onSetSection } = useNavigation();
  switch (orientation) {
    case 'desktop':
      return (
        <Card className="backdrop--blur__safari hidden rounded-xl border-themeGray bg-themeGray bg-opacity-60 bg-clip-padding p-1 backdrop-blur-2xl backdrop-filter lg:flex">
          <CardContent className="flex gap-2 p-0">
            {LEARNIFY_CONSTANTS.landingPageMenu.map((menuItem, index) => (
              <Link
                key={index}
                href={menuItem.path}
                {...(menuItem.section && {
                  onClick: () => onSetSection(menuItem.path),
                })}
                className={cn(
                  'flex items-center gap-2 rounded-xl px-4 py-2',
                  section === menuItem.path
                    ? 'border-[#27272A] bg-[#09090B]'
                    : ''
                )}
              >
                {section === menuItem.path && menuItem.icon}
                {menuItem.label}
              </Link>
            ))}
          </CardContent>
        </Card>
      );

    case 'mobile':
      return (
        <div className="mt-10 flex flex-col">
          {LEARNIFY_CONSTANTS.landingPageMenu.map((menuItem, index) => (
            <Link
              key={index}
              href={menuItem.path}
              {...(menuItem.section && {
                onClick: () => onSetSection(menuItem.path),
              })}
              className={cn(
                'flex items-center gap-2 rounded-xl px-4 py-2',
                section === menuItem.path ? 'border-[#27272A] bg-themeGray' : ''
              )}
            >
              {menuItem.icon}
              {menuItem.label}
            </Link>
          ))}
        </div>
      );
    default:
      return <></>;
  }
};

export default Menu;
