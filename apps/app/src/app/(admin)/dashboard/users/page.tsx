'use client';

import { DataTable } from '@/components/global/data-table';
import { useUsersTable } from '@/hooks/dashboard';
import { Button } from '@learnify/design-system/components/ui/button';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import type { User } from '@learnify/types';
import type { PaginationState } from '@tanstack/react-table';
import { UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { userColumns } from './_components/user-columns';

const UsersPage = () => {
  // Initialize pagination state from URL or defaults
  const [pagination, setPagination] = useState<PaginationState>(() => {
    // If running in the browser, check URL params
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const page = params.get('page');
      const size = params.get('size');

      if (page && size) {
        return {
          pageIndex: Math.max(0, Number.parseInt(page, 10) - 1), // Convert from 1-indexed to 0-indexed
          pageSize: Number.parseInt(size, 10),
        };
      }
    }

    // Default values
    return {
      pageIndex: 0,
      pageSize: 10,
    };
  });

  // Fetch data with current pagination
  const { data, isLoading, isError, error } = useUsersTable({
    skip: pagination.pageIndex * pagination.pageSize,
    take: pagination.pageSize,
  });

  // Memoized handler for pagination changes
  const handlePaginationChange = useCallback(
    (newPagination: PaginationState) => {
      setPagination(newPagination);
    },
    []
  );

  // Update URL when pagination changes (for bookmarking/sharing)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Use requestAnimationFrame to debounce URL updates
    const updateUrlParams = () => {
      const params = new URLSearchParams(window.location.search);
      params.set('page', String(pagination.pageIndex + 1)); // Convert to 1-indexed for URL
      params.set('size', String(pagination.pageSize));

      // Update URL without reloading the page
      window.history.replaceState(
        {},
        '',
        `${window.location.pathname}?${params.toString()}`
      );
    };

    // Debounce the URL update to avoid performance issues
    const timeoutId = setTimeout(() => {
      requestAnimationFrame(updateUrlParams);
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [pagination]);

  // Prepare server pagination data for the DataTable
  const serverPagination = data?.meta?.pagination
    ? {
        pageCount: data.meta.pagination.totalPages,
        pageIndex: data.meta.pagination.page - 1, // Convert from 1-indexed to 0-indexed
        pageSize: data.meta.pagination.limit,
        totalItems: data.meta.pagination.totalItems,
      }
    : undefined;

  return (
    <div className="mx-auto w-full max-w-[100rem] space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-3xl">Users</h1>
        <Button disabled>
          <UserPlus className="mr-2 h-4 w-4" />
          Add User
        </Button>
      </div>

      <div className="rounded-md border">
        {isLoading && !data ? ( // Only show skeleton on initial load, not on pagination changes
          <div className="space-y-4 p-8">
            <div className="flex items-center justify-between">
              <Skeleton className="h-10 w-64 rounded-lg" />
              <Skeleton className="h-10 w-24 rounded-lg" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-12 w-full rounded-lg" />
              {[...new Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-lg" />
              ))}
            </div>
            <div className="flex items-center justify-between pt-4">
              <Skeleton className="h-8 w-32 rounded-lg" />
              <Skeleton className="h-8 w-48 rounded-lg" />
            </div>
          </div>
        ) : isError ? (
          <div className="p-8 text-center">
            <p className="text-red-500">
              Error loading users:{' '}
              {error instanceof Error ? error.message : 'Unknown error'}
            </p>
          </div>
        ) : (
          <DataTable
            columns={userColumns}
            data={(data?.items as User[]) || []}
            filterKey="email"
            filterPlaceholder="Filter by email..."
            pageSize={pagination.pageSize}
            serverPagination={serverPagination}
            onPaginationChange={handlePaginationChange}
          />
        )}
      </div>
    </div>
  );
};

export default UsersPage;
