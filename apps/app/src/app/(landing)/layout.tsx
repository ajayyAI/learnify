import Navbar from '@/components/global/navbar';
import type * as React from 'react';

const LandingPageLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <main className="px-2 sm:px-0">
      <Navbar />
      {children}
    </main>
  );
};

export default LandingPageLayout;
