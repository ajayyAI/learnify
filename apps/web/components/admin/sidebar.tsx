'use client';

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
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { name: 'Courses', href: '/admin/courses', icon: BookOpen },
  { name: 'Students', href: '/admin/students', icon: Users },
  { name: 'Instructors', href: '/admin/instructors', icon: GraduationCap },
  { name: 'Analytics', href: '/admin/analytics', icon: BarChart2 },
  { name: 'Reviews', href: '/admin/reviews', icon: FileText },
  { name: 'Settings', href: '/admin/settings', icon: Settings },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { session, isLoading, signOut } = useSession();

  const handleSignOut = useCallback(async () => {
    try {
      await signOut();
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Failed to sign out:', error);
    }
  }, [signOut]);

  // Update main content padding when sidebar collapses
  useEffect(() => {
    const main = document.getElementById('main-content');
    if (main) {
      // Only apply padding on larger screens
      const updatePadding = () => {
        if (window.innerWidth >= 768) {
          // md breakpoint
          main.style.paddingLeft = collapsed ? '5rem' : '18rem';
        } else {
          main.style.paddingLeft = '0';
        }
      };

      // Initial update
      updatePadding();

      // Update on window resize
      window.addEventListener('resize', updatePadding);

      // Set transition
      main.style.transition = 'padding-left 300ms';

      // Cleanup
      return () => window.removeEventListener('resize', updatePadding);
    }
  }, [collapsed]);

  const NavContent = (
    <div
      className={cn(
        'flex h-screen flex-col bg-card transition-all duration-300',
        {
          'w-72': !collapsed,
          'w-20': collapsed,
        }
      )}
    >
      <div className="flex h-16 items-center gap-2 border-border/10 border-b px-6">
        <Link href="/admin" className="flex items-center gap-3">
          <Image
            src="/logo.svg"
            alt="Learnify"
            width={32}
            height={32}
            className="h-8 w-8"
          />
          {!collapsed && <span className="font-semibold">Learnify Admin</span>}
        </Link>
      </div>

      <nav className="flex-1 space-y-1 p-4">
        {navigation.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 font-medium text-sm transition-colors',
                isActive
                  ? 'bg-orange-500/10 text-orange-500'
                  : 'text-muted-foreground hover:bg-orange-500/5 hover:text-orange-500'
              )}
            >
              <item.icon className="h-5 w-5 flex-shrink-0" />
              {!collapsed && item.name}
            </Link>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="border-border/10 border-t p-4">
          {isLoading ? (
            <div className="h-10 w-full animate-pulse rounded-lg bg-muted" />
          ) : (
            session?.user && (
              <div className="flex items-center gap-3">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="flex h-10 w-full items-center gap-3 p-0 hover:bg-transparent"
                    >
                      <Avatar>
                        <AvatarImage
                          src={session.user.image || ''}
                          alt={session.user.name}
                        />
                        <AvatarFallback>{session.user.name}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 truncate text-left">
                        <div className="font-medium text-sm">
                          {session.user.name}
                        </div>
                        <div className="text-muted-foreground text-xs">
                          {session.user.email}
                        </div>
                      </div>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <div className="flex items-center justify-start gap-2 p-2">
                      <div className="flex flex-col space-y-1">
                        <p className="font-medium text-sm">
                          {session.user.name}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {session.user.email}
                        </p>
                      </div>
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="cursor-pointer text-destructive focus:text-destructive/90"
                      onClick={handleSignOut}
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Sign out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )
          )}
        </div>
      )}

      {/* Collapse Button */}
      <Button
        variant="ghost"
        size="icon"
        className="-right-4 absolute top-6 hidden h-8 w-8 rounded-full border bg-background md:flex"
        onClick={() => setCollapsed(!collapsed)}
      >
        {collapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
      </Button>
    </div>
  );

  return (
    <>
      {/* Mobile Sidebar */}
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

      {/* Desktop Sidebar */}
      <div className="hidden md:block">{NavContent}</div>
    </>
  );
}
