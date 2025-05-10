import { Footer } from '@/components/global/footer';
import Navbar from '@/components/global/navbar';
import type * as React from 'react';

const LandingPageLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="flex flex-col">
      <Navbar />
      <main className="min-h-screen flex-1 px-2 sm:px-4 lg:px-6">
        {children}
      </main>
      <Footer />
    </div>
  );
};

export default LandingPageLayout;
