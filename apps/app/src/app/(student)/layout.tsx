import Navbar from '@/components/global/navbar';
import type * as React from 'react';

const StudentPageLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <>
      <Navbar showMenu={false} />
      {children}
    </>
  );
};

export default StudentPageLayout;
