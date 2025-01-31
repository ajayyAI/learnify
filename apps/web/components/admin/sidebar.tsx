'use client';

import { useLocalStorage } from '@/hooks/use-local-storage';
import { useSession } from '@/hooks/use-session';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@learnify/design-system/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@learnify/design-system/components/ui/sheet';
import { cn } from '@learnify/design-system/lib/utils';
import {
  BarChart2,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

const navigation = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard, exact: true },
  { name: 'Courses', href: '/admin/courses', icon: BookOpen },
  { name: 'Categories', href: '/admin/categories', icon: Layers },
  { name: 'Users', href: '/admin/users', icon: Users },
  { name: 'Instructors', href: '/admin/instructors', icon: GraduationCap },
  { name: 'Analytics', href: '/admin/analytics', icon: BarChart2 },
  { name: 'Reviews', href: '/admin/reviews', icon: FileText },
  { name: 'Settings', href: '/admin/settings', icon: Settings },
];

const SidebarSkeleton = () => (
  <div className="flex h-screen w-56 flex-col bg-card shadow-lg">
    <div className="flex h-16 items-center border-border/10 border-b px-4">
      <div className="flex items-center gap-3">
        <div className="h-8 w-8 animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-24 animate-pulse rounded-md bg-muted" />
      </div>
    </div>

    <nav className="flex-1 space-y-1 p-2">
      {[...new Array(7)].map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-3 py-2.5">
          <div className="h-5 w-5 animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-24 animate-pulse rounded-md bg-muted" />
        </div>
      ))}
    </nav>

    <div className="border-border/10 border-t p-2">
      <div className="flex items-center gap-2">
        <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
        <div className="flex-1">
          <div className="mb-1 h-4 w-24 animate-pulse rounded-md bg-muted" />
          <div className="h-3 w-20 animate-pulse rounded-md bg-muted" />
        </div>
      </div>
    </div>
  </div>
);

export function AdminSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { session, isLoading, signOut } = useSession();
  const [collapsed, setCollapsed] = useLocalStorage(
    'admin-sidebar-collapsed',
    false
  );

  const handleSignOut = useCallback(async () => {
    try {
      await signOut();
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Failed to sign out:', error);
    }
  }, [signOut]);

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--sidebar-width',
      collapsed ? '5rem' : '14rem'
    );
  }, [collapsed]);

  const getIsActive = useCallback(
    (href: string, exact = false) => {
      if (exact) return pathname === href;
      return pathname.startsWith(`${href}/`) || pathname === href;
    },
    [pathname]
  );

  // Show skeleton during initial load
  if (isLoading) {
    return (
      <>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="h-10 w-10 md:hidden">
              <Menu className="h-6 w-6" />
              <span className="sr-only">Toggle navigation menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0">
            <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
            <SidebarSkeleton />
          </SheetContent>
        </Sheet>

        <div className="hidden md:block">
          <SidebarSkeleton />
        </div>
      </>
    );
  }

  const NavContent = (
    <div
      className={cn(
        'flex h-screen flex-col bg-card shadow-lg',
        'relative transition-all duration-300 ease-in-out',
        collapsed ? 'w-20' : 'w-56'
      )}
    >
      <div className="flex h-16 items-center border-border/10 border-b px-4">
        <Link
          href="/admin"
          className={cn(
            'flex items-center gap-3',
            collapsed ? 'justify-center' : 'justify-start'
          )}
          onClick={() => setOpen(false)}
        >
          <div className="flex-shrink-0">
            <Image
              src="/logo.svg"
              alt="Learnify"
              width={32}
              height={32}
              className="h-8 w-8"
              priority
              style={{ width: '32px', height: '32px' }}
            />
          </div>
          <span
            className={cn(
              'font-semibold transition-all duration-300',
              collapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'
            )}
          >
            Learnify Admin
          </span>
        </Link>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-2">
        {navigation.map((item) => {
          const isActive = getIsActive(item.href, item.exact);
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-sm transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                collapsed ? 'justify-center' : 'justify-start'
              )}
              onClick={() => setOpen(false)}
            >
              <item.icon className="h-5 w-5 flex-shrink-0" />
              <span
                className={cn(
                  'transition-all duration-300',
                  collapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'
                )}
              >
                {item.name}
              </span>
            </Link>
          );
        })}
      </nav>

      <div
        className={cn(
          'border-border/10 border-t p-2',
          collapsed ? 'hidden' : 'block'
        )}
      >
        {session?.user && (
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="flex h-10 w-full items-center gap-2 p-0 hover:bg-transparent"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage
                      src={session.user.image || ''}
                      alt={session.user.name}
                    />
                    <AvatarFallback>
                      {session.user.name[0].toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 truncate text-left">
                    <div className="truncate font-medium text-sm">
                      {session.user.name}
                    </div>
                    <div className="truncate text-muted-foreground text-xs">
                      {session.user.email}
                    </div>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                <div className="flex items-center gap-2 p-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage
                      src={session.user.image || ''}
                      alt={session.user.name}
                    />
                    <AvatarFallback>
                      {session.user.name[0].toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col">
                    <p className="truncate font-medium text-sm">
                      {session.user.name}
                    </p>
                    <p className="truncate text-muted-foreground text-xs">
                      {session.user.email}
                    </p>
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                  onClick={handleSignOut}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

      <Button
        variant="outline"
        size="icon"
        className={cn(
          '-right-3 absolute top-4 hidden h-6 w-6 rounded-full border-2',
          'border-background bg-background md:inline-flex'
        )}
        onClick={() => setCollapsed(!collapsed)}
      >
        {collapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
        <span className="sr-only">
          {collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        </span>
      </Button>
    </div>
  );

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="h-10 w-10 md:hidden">
            <Menu className="h-6 w-6" />
            <span className="sr-only">Toggle navigation menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
          {NavContent}
        </SheetContent>
      </Sheet>

      <div className="hidden md:block">{NavContent}</div>
    </>
  );
}
