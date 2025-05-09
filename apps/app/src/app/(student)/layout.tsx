import Navbar from '@/components/global/navbar';
import { createMetadata } from '@learnify/seo/metadata';
import type { Metadata } from 'next';
import type * as React from 'react';

export const metadata: Metadata = createMetadata({
  title: 'My Account',
  description: 'Manage your profile and enrolled courses',
  robots: {
    index: false,
    follow: true,
  },
});

const StudentPageLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <main className="px-4 sm:px-6 lg:px-8">
      <Navbar />
      {children}
    </main>
  );
};

export default StudentPageLayout;
