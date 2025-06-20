import { Suspense } from 'react';
import EditCourseClient from './client';

interface EditCoursePageProps {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ step?: string }>;
}

export default async function EditCoursePage({ params, searchParams }: EditCoursePageProps) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const currentStepParam = resolvedSearchParams.step || 'course-info';

  return (
    <Suspense fallback={
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex flex-col items-center space-y-4">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <p className="text-muted-foreground">Loading course data...</p>
          </div>
        </div>
      </div>
    }>
      <EditCourseClient 
        courseId={resolvedParams.courseId}
        currentStepParam={currentStepParam}
      />
    </Suspense>
  );
}
