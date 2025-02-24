import Navbar from '@/components/global/navbar';
import type * as React from 'react';

const LandingPageLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <>
      <Navbar />
      {children}
    </>
  );
};

export default LandingPageLayout;
