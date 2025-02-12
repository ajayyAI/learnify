import Navbar from '@/components/global/navbar';
import type * as React from 'react';

const LandingPageLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="container relative flex flex-col">
      <Navbar />
      {children}
    </div>
  );
};

export default LandingPageLayout;
