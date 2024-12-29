'use client';

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@learnify/design-system/components/ui/sheet';
import { cn } from '@learnify/design-system/lib/utils';
import {
  BarChart2,
  Bell,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Settings,
  Users,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const navigation = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { name: 'Courses', href: '/admin/courses', icon: BookOpen },
  { name: 'Students', href: '/admin/students', icon: Users },
  { name: 'Instructors', href: '/admin/instructors', icon: GraduationCap },
  { name: 'Analytics', href: '/admin/analytics', icon: BarChart2 },
  { name: 'Assignments', href: '/admin/assignments', icon: FileText },
  { name: 'Messages', href: '/admin/messages', icon: MessageSquare },
  { name: 'Notifications', href: '/admin/notifications', icon: Bell },
  { name: 'Settings', href: '/admin/settings', icon: Settings },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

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
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarImage src="/placeholder-avatar.jpg" alt="Admin" />
              <AvatarFallback>A</AvatarFallback>
            </Avatar>
            <div className="flex-1 truncate">
              <div className="font-medium text-sm">Admin User</div>
              <div className="text-muted-foreground text-xs">
                admin@learnify.com
              </div>
            </div>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <Settings className="h-4 w-4" />
            </Button>
          </div>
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
