'use client';

import { AdminTableSkeleton } from '@/components/global/admin-table-skeleton';
import { DataTable } from '@/components/global/data-table';
import { useGetAllContactMessages } from '@/hooks/support';
import type { SupportQueryParams } from '@/types';
import type { PaginationState } from '@tanstack/react-table';
import { useRouter } from 'next/navigation';
import type React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { contactMessageColumns } from './contact-message-columns';

interface ContactMessagesContentProps {
  initialPage: number;
  initialSize: number;
}

export function ContactMessagesContent({
  initialPage,
  initialSize,
}: ContactMessagesContentProps) {
  const router = useRouter();

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: initialPage - 1, // Convert from 1-indexed to 0-indexed
    pageSize: initialSize,
  });

  const queryParams: SupportQueryParams = useMemo(
    () => ({
      skip: pagination.pageIndex * pagination.pageSize,
      take: pagination.pageSize,
    }),
    [pagination]
  );

  const { data, isLoading, isError, error, isPlaceholderData } =
    useGetAllContactMessages(queryParams);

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
      router.replace(`/dashboard/support/contact?${params.toString()}`, {
        scroll: false,
      });
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [pagination, router]);

  const contactMessages = useMemo(() => data?.items || [], [data]);

  const serverConfig = useMemo(() => {
    if (!data?.pagination) return undefined;

    return {
      pagination: {
        pageIndex: (data.pagination.page || 1) - 1,
        pageSize: data.pagination.limit || pagination.pageSize,
        totalItems: data.pagination.totalItems || 0,
        totalPages: data.pagination.totalPages || 1,
      },
      onPaginationChange: handlePaginationChange,
      sorting: [],
    };
  }, [data?.pagination, pagination.pageSize, handlePaginationChange]);

  // Show skeleton while initial loading
  if (isLoading && !data && !isPlaceholderData) {
    return (
      <AdminTableSkeleton columnCount={6} rowCount={10} showAddButton={false} />
    );
  }

  if (isError) {
    return (
      <div className="mx-auto w-full max-w-[100rem] space-y-6 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-bold text-2xl md:text-3xl">Contact Messages</h1>
        </div>
        <div className="rounded-xl border border-border/50 bg-card p-8 text-center shadow-sm">
          <p className="text-destructive">
            Error loading contact messages:{' '}
            {error instanceof Error ? error.message : 'Unknown error'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[100rem] space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-bold text-2xl md:text-3xl">Contact Messages</h1>
      </div>

      <DataTable
        columns={contactMessageColumns}
        data={contactMessages}
        isLoading={false} // We handle loading state above
        filter={{
          key: 'name',
          placeholder: 'Filter by name or email...',
        }}
        serverConfig={serverConfig}
        enableRowSelection={true}
        emptyStateMessage="No contact messages found."
      />
    </div>
  );
}
