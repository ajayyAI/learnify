import { Separator } from '@learnify/design-system/components/ui/separator';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@learnify/design-system/components/ui/sidebar';
import type * as React from 'react';
import { BreadcrumbNav } from './_components/breadcrumb';
import { AppSidebar } from './_components/sidebar';

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <SidebarProvider>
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
