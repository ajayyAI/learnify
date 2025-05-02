'use client';

import { ChevronsUpDown, Home, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { useSession } from '@/hooks/session';
import { signOut } from '@/lib/auth-client';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@learnify/design-system/components/ui/dropdown-menu';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@learnify/design-system/components/ui/sidebar';
import { toast } from '@learnify/design-system/components/ui/sonner';

export function NavUser() {
  const { isMobile } = useSidebar();
  const { user, isPending } = useSession();
  const router = useRouter();

  const handleSignOutAndRedirect = async () => {
    await signOut({
      fetchOptions: {
        onSuccess: () => {
          toast.success('Signed out successfully');
          router.push('/sign-in');
        },
        onError: (_error) => {
          toast.error('Sign out failed', {
            description: 'Something went wrong. Please try again later',
          });
        },
      },
    });
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="h-8 w-8 rounded-lg">
                <AvatarImage
                  src={user?.image || undefined}
                  alt={user?.name || 'Admin'}
                />
                <AvatarFallback className="rounded-lg">CN</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">
                  {user?.name || 'Admin'}
                </span>
                <span className="truncate text-xs">
                  {user?.email || 'admin@learnify.io'}
                </span>
              </div>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg border bg-background shadow-lg"
            side={isMobile ? 'bottom' : 'right'}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage
                    src={user?.image || undefined}
                    alt={user?.name || 'Admin'}
                  />
                  <AvatarFallback className="rounded-lg">CN</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">
                    {user?.name || 'Admin'}
                  </span>
                  <span className="truncate text-xs">
                    {user?.email || 'admin@learnify.io'}
                  </span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="mx-1" />
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={() => router.push('/courses')}
            >
              <Home className="mr-2 size-4" />
              Home
            </DropdownMenuItem>
            <DropdownMenuSeparator className="mx-1 my-1" />
            <DropdownMenuItem
              onClick={handleSignOutAndRedirect}
              disabled={isPending}
              className="cursor-pointer text-red-400 hover:bg-destructive/10 hover:text-red-500 focus:bg-destructive/10 focus:text-red-500"
            >
              <LogOut className="mr-2 size-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
