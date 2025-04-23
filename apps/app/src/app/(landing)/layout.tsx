import Navbar from '@/components/global/navbar';
import type * as React from 'react';

const LandingPageLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <main className="px-4 sm:px-6 lg:px-8">
      <Navbar />
      {children}
    </main>
  );
};

export default LandingPageLayout;
