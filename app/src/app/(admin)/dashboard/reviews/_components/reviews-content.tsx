'use client';

import { DataTable } from '@/components/global/data-table';
import { AdminTableSkeleton } from '@/components/global/skeltons';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useGetAllReviews } from '@/hooks/review';
import type { Review, ReviewQueryParams } from '@/types';
import type { PaginationState } from '@tanstack/react-table';
import { BarChart3, Eye, EyeOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { reviewColumns } from './review-columns';

interface ReviewsContentProps {
  initialPage: number;
  initialSize: number;
  initialCourseId?: string;
  initialIsVisible?: boolean;
}

export function ReviewsContent({
  initialPage,
  initialSize,
  initialCourseId,
  initialIsVisible,
}: ReviewsContentProps) {
  const router = useRouter();

  // Initialize pagination state from props
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: initialPage - 1, // Convert from 1-indexed to 0-indexed
    pageSize: initialSize,
  });

  // Initialize filters
  const [courseId, setCourseId] = useState<string | undefined>(initialCourseId);
  const [isVisible, setIsVisible] = useState<boolean | undefined>(
    initialIsVisible
  );

  // Build query params
  const queryParams: ReviewQueryParams = useMemo(
    () => ({
      skip: pagination.pageIndex * pagination.pageSize,
      take: pagination.pageSize,
      courseId,
      isVisible,
    }),
    [pagination, courseId, isVisible]
  );

  // Fetch data with current pagination and filters
  const { data, isLoading, isError, error, isPlaceholderData } =
    useGetAllReviews(queryParams);

  // Memoized handler for pagination changes
  const handlePaginationChange = useCallback(
    (newPagination: PaginationState) => {
      setPagination(newPagination);
    },
    []
  );

  // Update URL when pagination or filters change
  useEffect(() => {
    const params = new URLSearchParams();
    params.set('page', String(pagination.pageIndex + 1)); // Convert to 1-indexed for URL
    params.set('size', String(pagination.pageSize));

    if (courseId) {
      params.set('courseId', courseId);
    }

    if (isVisible !== undefined) {
      params.set('isVisible', String(isVisible));
    }

    // Debounce the URL update to avoid performance issues
    const timeoutId = setTimeout(() => {
      router.replace(`/dashboard/reviews?${params.toString()}`, {
        scroll: false,
      });
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [pagination, courseId, isVisible, router]);

  // Prepare server config for the DataTable
  const serverConfig = useMemo(() => {
    if (!data?.pagination) return undefined;

    return {
      pagination: {
        pageIndex: (data.pagination.page || 1) - 1, // Convert from 1-indexed to 0-indexed
        pageSize: data.pagination.limit || pagination.pageSize,
        totalItems: data.pagination.totalItems || 0,
        totalPages: data.pagination.totalPages || 1,
      },
      onPaginationChange: handlePaginationChange,
      sorting: [],
    };
  }, [data?.pagination, pagination.pageSize, handlePaginationChange]);

  // Prepare reviews data
  const reviews = useMemo(() => data?.items || [], [data]);

  // Show skeleton while initial loading
  if (isLoading && !data && !isPlaceholderData) {
    return (
      <AdminTableSkeleton columnCount={8} rowCount={10} showAddButton={false} />
    );
  }

  if (isError) {
    return (
      <div className="mx-auto w-full max-w-[100rem] space-y-6 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-bold text-2xl md:text-3xl">Reviews</h1>
        </div>
        <div className="rounded-xl border border-border/50 bg-card p-8 text-center shadow-sm">
          <p className="text-destructive">
            Error loading reviews:{' '}
            {error instanceof Error ? error.message : 'Unknown error'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[100rem] space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-bold text-2xl md:text-3xl">Reviews</h1>
        <Button variant="outline" disabled>
          <BarChart3 className="mr-2 h-4 w-4" />
          View Statistics
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <label htmlFor="visibility-filter" className="font-medium text-sm">
            Status:
          </label>
          <Select
            value={
              isVisible === undefined ? 'all' : isVisible ? 'visible' : 'hidden'
            }
            onValueChange={(value) => {
              if (value === 'all') {
                setIsVisible(undefined);
              } else {
                setIsVisible(value === 'visible');
              }
              // Reset to first page when filter changes
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
          >
            <SelectTrigger className="w-[140px]" id="visibility-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Reviews</SelectItem>
              <SelectItem value="visible">
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4" />
                  Visible
                </div>
              </SelectItem>
              <SelectItem value="hidden">
                <div className="flex items-center gap-2">
                  <EyeOff className="h-4 w-4" />
                  Hidden
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Course filter could be added here in the future */}
        {courseId && (
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm">
              Filtered by course: {courseId}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setCourseId(undefined);
                setPagination((prev) => ({ ...prev, pageIndex: 0 }));
              }}
            >
              Clear
            </Button>
          </div>
        )}
      </div>

      <DataTable
        columns={reviewColumns}
        data={reviews as Review[]}
        isLoading={false} // We handle loading state above
        filter={{
          key: 'userName',
          placeholder: 'Filter by user name...',
        }}
        serverConfig={serverConfig}
        enableRowSelection={true}
        emptyStateMessage="No reviews found."
      />
    </div>
  );
}
