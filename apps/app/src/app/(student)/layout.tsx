import Navbar from '@/components/global/navbar';
import type * as React from 'react';

const StudentPageLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <main className="px-2 sm:px-0">
      <Navbar showMenu={false} />
      {children}
    </main>
  );
};

export default StudentPageLayout;
