'use client';

import { Separator } from '@learnify/design-system/components/ui/separator';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@learnify/design-system/components/ui/sidebar';
import { useCallback, useEffect, useState } from 'react';
import type * as React from 'react';
import AdminCheck from './_components/admin-check';
import { BreadcrumbNav } from './_components/breadcrumb';
import { AppSidebar } from './_components/sidebar';

// Cookie name should match the one in the design system
const SIDEBAR_COOKIE_NAME = 'sidebar_state';

/**
 * Parse cookies efficiently using a single pass
 * @returns The parsed cookie object
 */
function parseCookies(): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (typeof document === 'undefined') return cookies;

  document.cookie.split(';').forEach((cookie) => {
    const [name, value] = cookie.trim().split('=');
    if (name) cookies[name] = value || '';
  });

  return cookies;
}

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  // Initialize with null to avoid hydration mismatch
  const [defaultOpen, setDefaultOpen] = useState<boolean | null>(null);

  // Read cookie on client-side only to avoid hydration mismatch
  useEffect(() => {
    const cookies = parseCookies();
    const sidebarState = cookies[SIDEBAR_COOKIE_NAME];

    // Default to expanded if no cookie exists or is set to true
    setDefaultOpen(sidebarState !== 'false');
  }, []);

  // Memoize the minimal loading layout to prevent unnecessary re-renders
  const loadingLayout = useCallback(
    () => (
      <div className="h-screen w-screen bg-background">
        <AdminCheck />
      </div>
    ),
    []
  );

  // Only render when we have determined the initial state
  if (defaultOpen === null) {
    return loadingLayout();
  }

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AdminCheck />
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 items-center border-b">
          <div className="flex w-full items-center px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator className="mr-2 h-4" orientation="vertical" />
            <BreadcrumbNav />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[100rem] p-4">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
};

export default AdminLayout;
