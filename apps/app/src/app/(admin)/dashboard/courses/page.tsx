'use client';

import { courseColumns } from '@/app/(admin)/dashboard/courses/_components/course-columns';
import { DataTable } from '@/components/global/data-table';
import { useCoursesTable } from '@/hooks/dashboard';
import { Button } from '@learnify/design-system/components/ui/button';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { PlusCircle } from 'lucide-react';

import type { Course } from '@learnify/types';

const CoursesPage = () => {
  const { data: courses, isLoading } = useCoursesTable();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-3xl">Courses</h1>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create Course
        </Button>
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
            data={(courses as Course[]) || []}
            filterKey="title"
            filterPlaceholder="Filter courses..."
          />
        )}
      </div>
    </div>
  );
};

export default CoursesPage;
