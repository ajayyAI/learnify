'use client';

import { LEARNIFY_CONSTANTS } from '@/constants';
import { useAuthSignOut } from '@/hooks/authentication';
import { Logout } from '@/icons';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import Link from 'next/link';
import { DropDown } from '../drop-down';
import { Loader } from '../loader';

interface UserAvatarProps {
  image?: string | null;
  name?: string;
  className?: string;
  isAdmin?: boolean;
}

export const UserAvatar = ({
  image,
  name,
  className,
  isAdmin,
}: UserAvatarProps) => {
  const { isLoading, handleSignOut } = useAuthSignOut();
  return (
    <DropDown
      title="Account"
      trigger={
        <Avatar
          className={cn('h-8 w-8 cursor-pointer sm:h-10 sm:w-10', className)}
        >
          <AvatarImage
            alt={`${name || 'User'} avatar`}
            src={image || undefined}
          />
          <AvatarFallback>{name?.[0] || 'U'}</AvatarFallback>
        </Avatar>
      }
    >
      <div className="flex flex-col gap-y-2">
        {LEARNIFY_CONSTANTS.userWidgetMenu.map((item) => {
          if (item.isAdmin && !isAdmin) return null;
          return (
            <Link
              key={item.id}
              href={item.path}
              className="flex items-center gap-x-2 rounded px-3 transition-colors"
            >
              <div className="flex w-6 flex-shrink-0 items-center justify-center">
                {item.icon}
              </div>
              <span>{item.label}</span>
            </Link>
          );
        })}
        <Button
          disabled={isLoading}
          onClick={() => handleSignOut()}
          variant="link"
          className="flex items-center justify-start gap-x-2 rounded px-3 text-red-400 transition-colors hover:no-underline focus:outline-none focus:ring-0 focus-visible:ring-0"
        >
          <Loader loading={isLoading}>
            <div className="flex w-6 flex-shrink-0 items-center justify-center">
              <Logout />
            </div>
            <span>Logout</span>
          </Loader>
        </Button>
      </div>
    </DropDown>
  );
};
