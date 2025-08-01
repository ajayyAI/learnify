'use client';

import type { PaginationState, SortingState } from '@tanstack/react-table';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import type React from 'react';
import type { UseTableStateOptions } from './types';

/**
 * Custom hook for managing table state with URL synchronization
 * Provides consistent pagination and sorting state management across all tables
 */
export function useTableState({
  initialPage = 1,
  initialSize = 10,
  enableUrlSync = true,
  basePath = '',
}: UseTableStateOptions = {}) {
  const router = useRouter();

  // Initialize pagination state
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: initialPage - 1, // Convert from 1-indexed to 0-indexed
    pageSize: initialSize,
  });

  // Initialize sorting state
  const [sorting, setSorting] = useState<SortingState>([]);

  // Memoized handler for pagination changes
  const handlePaginationChange = useCallback(
    (updater: React.SetStateAction<PaginationState>) => {
      setPagination(updater);
    },
    []
  );

  // Memoized handler for sorting changes
  const handleSortingChange = useCallback(
    (updater: React.SetStateAction<SortingState>) => {
      setSorting(updater);
    },
    []
  );

  // Update URL when pagination or sorting changes
  useEffect(() => {
    if (!enableUrlSync) return;

    const params = new URLSearchParams();
    params.set('page', String(pagination.pageIndex + 1)); // Convert to 1-indexed for URL
    params.set('size', String(pagination.pageSize));

    // Add sorting to URL if present
    if (sorting.length > 0) {
      const sortParam = sorting
        .map((sort) => `${sort.id}:${sort.desc ? 'desc' : 'asc'}`)
        .join(',');
      params.set('sort', sortParam);
    }

    // Debounce the URL update to avoid performance issues
    const timeoutId = setTimeout(() => {
      const url = basePath
        ? `${basePath}?${params.toString()}`
        : `?${params.toString()}`;
      router.replace(url, { scroll: false });
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [pagination, sorting, enableUrlSync, basePath, router]);

  return {
    pagination,
    sorting,
    handlePaginationChange,
    handleSortingChange,
    // Helper to get query parameters for API calls
    getQueryParams: () => ({
      skip: pagination.pageIndex * pagination.pageSize,
      take: pagination.pageSize,
      sort: sorting.length > 0 ? sorting : undefined,
    }),
  };
}
