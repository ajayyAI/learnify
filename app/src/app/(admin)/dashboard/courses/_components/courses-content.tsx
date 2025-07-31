'use client';

import { AdminTableSkeleton } from '@/components/global/admin-table-skeleton';
import { DataTable } from '@/components/global/data-table';
import { useTableState } from '@/components/global/data-table/use-table-state';
import { useCoursesAdmin } from '@/hooks/course';
import { useMemo } from 'react';
import { AddCourseModal } from './add-course-modal';
import { courseColumns } from './course-columns';

interface CoursesContentProps {
  initialPage?: number;
  initialSize?: number;
}

export function CoursesContent({
  initialPage = 1,
  initialSize = 10,
}: CoursesContentProps = {}) {
  const { pagination, handlePaginationChange, getQueryParams } = useTableState({
    initialPage,
    initialSize,
    enableUrlSync: true,
    basePath: '/dashboard/courses',
  });

  const queryParams = getQueryParams();
  const {
    data: courses,
    isLoading,
    isError,
    error,
  } = useCoursesAdmin(queryParams);

  // Prepare server config for the DataTable
  const serverConfig = useMemo(() => {
    if (!courses?.pagination) return undefined;

    return {
      pagination: {
        pageIndex: (courses.pagination.page || 1) - 1, // Convert from 1-indexed to 0-indexed
        pageSize: courses.pagination.limit || pagination.pageSize,
        totalItems: courses.pagination.totalItems || 0,
        totalPages: courses.pagination.totalPages || 1,
      },
      onPaginationChange: handlePaginationChange,
      sorting: [],
    };
  }, [courses?.pagination, pagination.pageSize, handlePaginationChange]);

  // Show skeleton while initial loading
  if (isLoading && !courses) {
    return (
      <AdminTableSkeleton columnCount={6} rowCount={10} showAddButton={true} />
    );
  }

  return (
    <div className="mx-auto w-full max-w-[100rem] space-y-6 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-2xl md:text-3xl">Courses</h1>
        <AddCourseModal />
      </div>

      <DataTable
        columns={courseColumns}
        data={courses?.courses || []}
        isLoading={false} // We handle loading state above
        error={isError ? (error as Error) : null}
        filter={{
          key: 'title',
          placeholder: 'Filter courses...',
        }}
        serverConfig={serverConfig}
        enableRowSelection={true}
        emptyStateMessage="No courses found. Create your first course to get started."
      />
    </div>
  );
}
