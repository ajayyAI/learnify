import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CourseEditLayoutClient } from './_components/shared/course-edit';

interface CourseEditPageProps {
  params: Promise<{ courseId: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: `Edit Course - Course Management`,
    description: 'Edit course information and content',
  };
}

export default async function CourseEditPage({ params }: CourseEditPageProps) {
  const { courseId } = await params;

  return (
    <Suspense fallback={<div>Loading course editor...</div>}>
      <CourseEditLayoutClient courseId={courseId} />
    </Suspense>
  );
}
