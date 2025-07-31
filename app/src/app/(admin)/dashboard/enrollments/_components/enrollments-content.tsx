'use client';

import { AdminTableSkeleton } from '@/components/global/admin-table-skeleton';
import { DataTable } from '@/components/global/data-table';
import { useGetAllEnrollments } from '@/hooks/enrollment';
import type { EnrollmentQueryParams } from '@/types';
import type { PaginationState } from '@tanstack/react-table';
import { useRouter } from 'next/navigation';
import type React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  type ApiPaginationMeta,
  type EnrollmentData,
  enrollmentColumns,
} from './enrollment-columns';

interface EnrollmentsContentProps {
  initialPage: number;
  initialSize: number;
}

export function EnrollmentsContent({
  initialPage,
  initialSize,
}: EnrollmentsContentProps) {
  const router = useRouter();

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: initialPage - 1, // Convert from 1-indexed to 0-indexed
    pageSize: initialSize,
  });

  const queryParams: EnrollmentQueryParams = useMemo(
    () => ({
      skip: pagination.pageIndex * pagination.pageSize,
      take: pagination.pageSize,
    }),
    [pagination]
  );

  const { data, isLoading, isError, error, isPlaceholderData } =
    useGetAllEnrollments(queryParams);

  const handlePaginationChange = useCallback(
    (updater: React.SetStateAction<PaginationState>) => {
      setPagination(updater);
    },
    []
  );

  useEffect(() => {
    const params = new URLSearchParams();
    params.set('page', String(pagination.pageIndex + 1));
    params.set('size', String(pagination.pageSize));

    const timeoutId = setTimeout(() => {
      router.replace(`/dashboard/enrollments?${params.toString()}`, {
        scroll: false,
      });
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [pagination, router]);

  const enrollmentsData = useMemo(
    () => (data?.enrollments as EnrollmentData[] | undefined) || [],
    [data]
  );

  const serverConfig = useMemo(() => {
    const apiPagination = data?.pagination as ApiPaginationMeta | undefined;
    if (!apiPagination) return undefined;

    return {
      pagination: {
        pageIndex: (apiPagination.currentPage || 1) - 1,
        pageSize: apiPagination.itemsPerPage || pagination.pageSize,
        totalItems: apiPagination.totalItems || 0,
        totalPages: apiPagination.totalPages || 1,
      },
      onPaginationChange: handlePaginationChange,
      sorting: [],
    };
  }, [data?.pagination, pagination.pageSize, handlePaginationChange]);

  // Show skeleton while initial loading
  if (isLoading && !data && !isPlaceholderData) {
    return (
      <AdminTableSkeleton columnCount={7} rowCount={10} showAddButton={false} />
    );
  }

  if (isError) {
    return (
      <div className="mx-auto w-full max-w-[100rem] space-y-6 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-bold text-2xl md:text-3xl">Enrollments</h1>
        </div>
        <div className="rounded-xl border border-border/50 bg-card p-8 text-center shadow-sm">
          <p className="text-destructive">
            Error loading enrollments:{' '}
            {error instanceof Error ? error.message : 'Unknown error'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[100rem] space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-bold text-2xl md:text-3xl">Enrollments</h1>
      </div>

      <DataTable
        columns={enrollmentColumns}
        data={enrollmentsData}
        isLoading={false} // We handle loading state above
        filter={{
          key: 'course.title',
          placeholder: 'Filter by course title...',
        }}
        serverConfig={serverConfig}
        enableRowSelection={true}
        emptyStateMessage="No enrollments found."
      />
    </div>
  );
}
