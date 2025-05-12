'use client';

import { DataTable } from '@/components/global/data-table';
import type { ServerPaginationState } from '@/components/global/data-table/types';
import { useGetAllEnrollments } from '@/hooks/enrollment';
import type { EnrollmentQueryParams } from '@/types';

import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import type { PaginationState } from '@tanstack/react-table';
import { useRouter, useSearchParams } from 'next/navigation';
import type React from 'react';
import { type JSX, useCallback, useEffect, useMemo, useState } from 'react';
import {
  type ApiPaginationMeta,
  type EnrollmentData,
  enrollmentColumns,
} from './_components/enrollment-columns';

const EnrollmentsPage = (): JSX.Element => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [pagination, setPagination] = useState<PaginationState>(() => {
    const page = searchParams.get('page');
    const size = searchParams.get('size');
    return {
      pageIndex: page ? Math.max(0, Number.parseInt(page, 10) - 1) : 0,
      pageSize: size ? Number.parseInt(size, 10) : 10,
    };
  });

  const queryParams: EnrollmentQueryParams = useMemo(() => {
    const params: EnrollmentQueryParams = {
      skip: pagination.pageIndex * pagination.pageSize,
      take: pagination.pageSize,
    };
    return params;
  }, [pagination]);

  const { data, isLoading, isError, error, isPlaceholderData } =
    useGetAllEnrollments(queryParams);

  const handlePaginationChange = useCallback(
    (updater: React.SetStateAction<PaginationState>) => {
      setPagination(updater);
    },
    []
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('page', String(pagination.pageIndex + 1));
    params.set('size', String(pagination.pageSize));

    const timeoutId = setTimeout(() => {
      router.replace(`${window.location.pathname}?${params.toString()}`, {
        scroll: false,
      });
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [pagination, router]);

  const enrollmentsData = useMemo(
    () => (data?.enrollments as EnrollmentData[] | undefined) || [],
    [data]
  );

  const serverPagination: ServerPaginationState | undefined = useMemo(() => {
    const apiPagination = data?.pagination as ApiPaginationMeta | undefined;
    if (!apiPagination) return undefined;
    return {
      pageCount: apiPagination.totalPages || 1, // Ensure pageCount is never 0
      pageIndex: (apiPagination.currentPage || 1) - 1, // Ensure currentPage is never undefined
      pageSize: apiPagination.itemsPerPage || pagination.pageSize, // Use current pageSize as fallback
      totalItems: apiPagination.totalItems || 0, // Ensure totalItems is never undefined
    };
  }, [data?.pagination, pagination.pageSize]);

  if (isLoading && !data && !isPlaceholderData) {
    return (
      <div className="mx-auto w-full max-w-[100rem] space-y-6 p-4 md:p-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-48 rounded-lg" />
          <Skeleton className="h-10 w-32 rounded-lg" />
        </div>
        <div className="rounded-md border p-2 sm:p-4">
          <div className="flex items-center justify-between py-4">
            <Skeleton className="h-10 w-64 rounded-lg" />
            <Skeleton className="h-10 w-24 rounded-lg" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-12 w-full rounded-lg" />
            {[...new Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
          <div className="flex items-center justify-between border-t p-4">
            <Skeleton className="h-8 w-32 rounded-lg" />
            <Skeleton className="h-8 w-48 rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-500">
          Error loading enrollments:{' '}
          {error instanceof Error ? error.message : 'Unknown error'}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[100rem] space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-bold text-2xl md:text-3xl">Enrollments</h1>
        <div className="flex items-center gap-2">
          {/* 
          <Button disabled>
            <UserPlus className="mr-2 h-4 w-4" />
            Add Enrollment
          </Button> 
          */}
        </div>
      </div>

      <DataTable
        columns={enrollmentColumns}
        data={enrollmentsData}
        filterKey="course.title"
        filterPlaceholder="Filter by user ID..."
        serverPagination={serverPagination}
        onPaginationChange={handlePaginationChange}
      />
    </div>
  );
};

export default EnrollmentsPage;
