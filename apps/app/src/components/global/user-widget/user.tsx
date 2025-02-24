'use client';

import { BriefCaseDuoToneBlack, Dashboard, Logout, Settings } from '@/icons';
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
  isAdmin?: boolean;
}

export const UserAvatar = ({
  image,
  name,
  className,
  isAdmin,
}: UserAvatarProps) => {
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
        {isAdmin && (
          <Link
            href="/admin"
            className="flex items-center gap-x-2 rounded px-3 transition-colors"
          >
            <div className="flex w-6 flex-shrink-0 items-center justify-center">
              <Dashboard />
            </div>
            <span>Admin Panel</span>
          </Link>
        )}
        <Link
          href="/enrolled-courses"
          className="flex items-center gap-x-2 rounded px-3 transition-colors"
        >
          <div className="flex w-6 flex-shrink-0 items-center justify-center">
            <BriefCaseDuoToneBlack />
          </div>
          <span>Enrolled courses</span>
        </Link>
        <Link
          href="/settings"
          className="flex items-center gap-x-2 rounded px-3 transition-colors"
        >
          <div className="flex w-6 flex-shrink-0 items-center justify-center">
            <Settings />
          </div>
          <span>Settings</span>
        </Link>
        <Button
          variant="ghost"
          className="flex items-center justify-start gap-x-2 rounded px-3 transition-colors"
        >
          <div className="flex w-6 flex-shrink-0 items-center justify-center">
            <Logout />
          </div>
          <span>Logout</span>
        </Button>
      </div>
    </DropDown>
  );
};
