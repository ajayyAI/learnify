import type React from 'react';

interface EditCourseLayoutProps {
  children: React.ReactNode;
  params: Promise<{
    courseId: string;
  }>;
}

export default async function EditCourseLayout({
  children,
}: EditCourseLayoutProps) {
  return <>{children}</>;
}
