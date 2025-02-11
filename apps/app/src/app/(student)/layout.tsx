import LandingPageNavbar from '@/components/global/landing-navbar';
import type * as React from 'react';

const StudentPageLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="container relative flex flex-col">
      <LandingPageNavbar />
      {children}
    </div>
  );
};

export default StudentPageLayout;
