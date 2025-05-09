import { Separator } from '@learnify/design-system/components/ui/separator';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@learnify/design-system/components/ui/sidebar';
import { createMetadata } from '@learnify/seo/metadata';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import type * as React from 'react';
import AdminCheck from './_components/admin-check';
import { BreadcrumbNav } from './_components/breadcrumb';
import { AppSidebar } from './_components/sidebar';

export const metadata: Metadata = createMetadata({
  title: 'Admin Dashboard',
  description: 'Learnify administration panel',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    noarchive: true,
    nosnippet: true,
  },
  openGraph: {
    images: [
      {
        url: '/og-image-1.png',
        width: 1200,
        height: 630,
        alt: 'Learnify Admin Dashboard',
      },
    ],
  },
});

const AdminLayout = async ({ children }: { children: React.ReactNode }) => {
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get('sidebar_state')?.value === 'true';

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
