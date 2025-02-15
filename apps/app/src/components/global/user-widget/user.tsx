'use client';

import { Logout, Settings } from '@/icons';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import Link from 'next/link';
import { DropDown } from '../drop-down';

interface UserAvatarProps {
  image?: string;
  name?: string;
  className?: string;
}

export const UserAvatar = ({ image, name, className }: UserAvatarProps) => {
  return (
    <DropDown
      title="Account"
      trigger={
        <Avatar
          className={cn('h-8 w-8 cursor-pointer sm:h-10 sm:w-10', className)}
        >
          <AvatarImage alt="user" src={image || undefined} />
          <AvatarFallback>{name?.[0] || 'U'}</AvatarFallback>
        </Avatar>
      }
    >
      <Link href="/settings" className="flex gap-x-2 px-2">
        <Settings /> Settings
      </Link>
      <Button
        variant="ghost"
        className="flex w-full justify-start gap-x-2 px-2"
      >
        <Logout />
        Logout
      </Button>
    </DropDown>
  );
};
