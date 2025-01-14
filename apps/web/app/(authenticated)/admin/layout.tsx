import { AdminSidebar } from '@/components/admin/sidebar';
import { createMetadata } from '@learnify/seo/metadata';
import type { Metadata } from 'next';
import type { PropsWithChildren } from 'react';

const meta = {
  title: 'Admin Dashboard',
  description:
    'Manage your courses, students, and more with our admin dashboard.',
};

export const metadata: Metadata = createMetadata(meta);

export default function AdminLayout({ children }: PropsWithChildren) {
  return (
    <div className="relative min-h-screen bg-background">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <div className="fixed top-0 left-0 z-20 hidden h-screen md:block">
          <AdminSidebar />
        </div>
        {/* Mobile Sidebar */}
        <div className="fixed top-4 right-4 z-30 md:hidden">
          <AdminSidebar />
        </div>
        {/* Main Content */}
        <div
          id="main-content"
          className="flex-1 transition-[padding-left] duration-300 md:pl-[var(--sidebar-width,14rem)]"
        >
          <main className="container mx-auto p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
