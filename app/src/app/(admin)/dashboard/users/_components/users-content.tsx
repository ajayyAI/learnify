'use client';

import { AdminTableSkeleton } from '@/components/global/admin-table-skeleton';
import { DataTable } from '@/components/global/data-table';
import { Button } from '@/components/ui/button';
import { useUsersTable } from '@/hooks/dashboard';
import type { User } from '@/types';
import type { PaginationState } from '@tanstack/react-table';
import { UserPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { userColumns } from './user-columns';

interface UsersContentProps {
  initialPage: number;
  initialSize: number;
}

export function UsersContent({ initialPage, initialSize }: UsersContentProps) {
  const router = useRouter();

  // Initialize pagination state from props
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: initialPage - 1, // Convert from 1-indexed to 0-indexed
    pageSize: initialSize,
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
    const params = new URLSearchParams();
    params.set('page', String(pagination.pageIndex + 1)); // Convert to 1-indexed for URL
    params.set('size', String(pagination.pageSize));

    // Debounce the URL update to avoid performance issues
    const timeoutId = setTimeout(() => {
      router.replace(`/dashboard/users?${params.toString()}`, {
        scroll: false,
      });
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [pagination, router]);

  // Prepare server config for the DataTable
  const serverConfig = data?.meta?.pagination
    ? {
        pagination: {
          pageIndex: data.meta.pagination.page - 1, // Convert from 1-indexed to 0-indexed
          pageSize: data.meta.pagination.limit,
          totalItems: data.meta.pagination.totalItems,
          totalPages: data.meta.pagination.totalPages,
        },
        onPaginationChange: handlePaginationChange,
        sorting: [],
      }
    : undefined;

  // Show skeleton while initial loading
  if (isLoading && !data) {
    return (
      <AdminTableSkeleton columnCount={6} rowCount={10} showAddButton={true} />
    );
  }

  return (
    <div className="mx-auto w-full max-w-[100rem] space-y-6 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-2xl md:text-3xl">Users</h1>
        <Button disabled>
          <UserPlus className="mr-2 h-4 w-4" />
          Add User
        </Button>
      </div>

      {isError ? (
        <div className="rounded-xl border border-border/50 bg-card p-8 text-center shadow-sm">
          <p className="text-destructive">
            Error loading users:{' '}
            {error instanceof Error ? error.message : 'Unknown error'}
          </p>
        </div>
      ) : (
        <DataTable
          columns={userColumns}
          data={(data?.items as User[]) || []}
          isLoading={false} // We handle loading state above
          filter={{
            key: 'email',
            placeholder: 'Filter by email...',
          }}
          serverConfig={serverConfig}
          enableRowSelection={true}
          emptyStateMessage="No users found."
        />
      )}
    </div>
  );
}
