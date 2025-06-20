import type React from 'react';
import WizardProgressIndicator from './_components/shared/progress-indicator';

interface EditCourseLayoutProps {
  children: React.ReactNode;
}

export default function EditCourseLayout({ children }: EditCourseLayoutProps) {
  return (
    <>
      <WizardProgressIndicator />
      <main className="container mx-auto p-6">{children}</main>
    </>
  );
}
