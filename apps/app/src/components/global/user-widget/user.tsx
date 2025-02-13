'use client';

import { Logout, Settings } from '@/icons';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import { Button } from '@learnify/design-system/components/ui/button';
import Link from 'next/link';
import { DropDown } from '../drop-down';

export const UserAvatar = () => {
  return (
    <DropDown
      title="Account"
      trigger={
        <Avatar className="cursor-pointer">
          <AvatarImage alt="user" />
          <AvatarFallback>U</AvatarFallback>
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
