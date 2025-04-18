'use client';

import { AddCourseModal } from '@/app/(admin)/dashboard/courses/_components/add-course-modal';
import { courseColumns } from '@/app/(admin)/dashboard/courses/_components/course-columns';
import { DataTable } from '@/components/global/data-table';
import { useCourses } from '@/hooks/dashboard';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';

const CoursesPage = () => {
  const { data: courses, isLoading } = useCourses({ includeRelations: true });

  return (
    <div className="mx-auto w-full max-w-[100rem] space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-3xl">Courses</h1>
        <AddCourseModal />
      </div>
      <div className="rounded-md border">
        {isLoading ? (
          <div className="space-y-4 p-8">
            <Skeleton className="h-8 w-full max-w-sm" />
            <Skeleton className="h-96 w-full" />
          </div>
        ) : (
          <DataTable
            columns={courseColumns}
            data={courses?.data || []}
            filterKey="title"
            filterPlaceholder="Filter courses..."
          />
        )}
      </div>
    </div>
  );
};

export default CoursesPage;
