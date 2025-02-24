import Navbar from '@/components/global/navbar';
import type * as React from 'react';

const LandingPageLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className='relative flex flex-col px-2 sm:px-4'>
      <Navbar />
      {children}
    </div>
  );
};

export default LandingPageLayout;
