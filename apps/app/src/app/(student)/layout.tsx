import BackdropGradient from '@/components/global/backdrop-gradient';
import Navbar from '@/components/global/navbar';
import type * as React from 'react';

const StudentPageLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <main className="px-2 sm:px-0">
      <Navbar showMenu={false} />
      <BackdropGradient
        className="h-2/6 w-4/12 opacity-40"
        container="flex flex-col items-center"
      >
        {children}
      </BackdropGradient>
    </main>
  );
};

export default StudentPageLayout;
