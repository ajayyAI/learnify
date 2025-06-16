'use client';

import { ConfirmationDialog } from '@/components/global/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { LEARNIFY_CONSTANTS } from '@/constants';
import { useAuthSignOut } from '@/hooks/authentication';
import { Logout } from '@/icons';
import { useSessionContext } from '@/providers/session-provider';

import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useState } from 'react';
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
  const { user } = useSessionContext();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <DropDown
        open={isOpen}
        onOpenChange={setIsOpen}
        title="Account"
        trigger={
          <Avatar
            className={cn(
              'h-8 w-8 cursor-pointer border border-transparent transition-all duration-200 hover:border-white/10 hover:ring-2 hover:ring-white/10 sm:h-10 sm:w-10',
              className
            )}
          >
            <AvatarImage
              alt={`${name || 'User'} avatar`}
              src={image || undefined}
            />
            <AvatarFallback>{name?.[0] || 'U'}</AvatarFallback>
          </Avatar>
        }
      >
        {/* User info section */}
        <Link
          href="/account"
          className="block no-underline"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-3 flex items-center space-x-3 rounded-md p-2 hover:bg-muted/50">
            <Avatar className="h-10 w-10 border border-white/10">
              <AvatarImage
                alt={`${user?.name || 'User'} avatar`}
                src={user?.image || undefined}
              />
              <AvatarFallback>{user?.name?.[0] || 'U'}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col overflow-hidden">
              <span className="truncate font-medium text-sm">
                {user?.name || 'User'}
              </span>
              <span className="truncate text-gray-400 text-xs">
                {user?.email || ''}
              </span>
            </div>
          </div>
        </Link>

        {/* Navigation links */}
        <div className="flex flex-col gap-y-1">
          {LEARNIFY_CONSTANTS.userWidgetMenu.map((item) => {
            if (item.isAdmin && !isAdmin) return null;
            return (
              <Link
                key={item.id}
                href={item.path}
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-x-2 rounded-md p-2 text-gray-200 text-sm transition-colors hover:bg-muted/50"
              >
                <div className="flex w-5 flex-shrink-0 items-center justify-center">
                  {item.icon}
                </div>
                <span>{item.label}</span>
              </Link>
            );
          })}
          <Button
            disabled={isLoading}
            onClick={() => setShowLogoutConfirm(true)}
            variant="ghost"
            className="mt-1 flex w-full items-center justify-start gap-x-2 rounded-md p-2 text-red-400 text-sm transition-colors hover:bg-muted/50 hover:text-red-300 hover:no-underline focus:outline-none focus:ring-0 focus-visible:ring-0"
          >
            <Loader loading={isLoading}>
              <div className="flex w-5 flex-shrink-0 items-center justify-center">
                <Logout />
              </div>
              <span>Logout</span>
            </Loader>
          </Button>
        </div>
      </DropDown>

      <ConfirmationDialog
        open={showLogoutConfirm}
        onOpenChange={setShowLogoutConfirm}
        title="Logout"
        description="Are you sure you want to logout from your account?"
        icon={<Logout />}
        confirmLabel="Logout"
        confirmVariant="destructive"
        onConfirm={handleSignOut}
        loading={isLoading}
      />
    </>
  );
};
