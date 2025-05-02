'use client';

import type { Table } from '@tanstack/react-table';
import * as React from 'react';

import { Button } from '@learnify/design-system/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@learnify/design-system/components/ui/select';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';

interface DataTablePaginationProps<TData> {
  table: Table<TData>;
  pageSizeOptions?: number[];
  totalItems?: number; // Total number of items from server pagination
}

export function DataTablePagination<TData>({
  table,
  pageSizeOptions = [10, 20, 30, 50, 100],
  totalItems,
}: DataTablePaginationProps<TData>) {
  // Use server-provided total items count if available, otherwise use client-side count
  const totalRowCount = React.useMemo(
    () => totalItems ?? table.getFilteredRowModel().rows.length,
    [totalItems, table.getFilteredRowModel]
  );

  // For server-side pagination, we need to calculate the range of items being displayed
  const { pageIndex, pageSize } = table.getState().pagination;
  const startItem = React.useMemo(
    () => pageIndex * pageSize + 1,
    [pageIndex, pageSize]
  );
  const endItem = React.useMemo(
    () => Math.min((pageIndex + 1) * pageSize, totalRowCount),
    [pageIndex, pageSize, totalRowCount]
  );

  // Handle page size change with debounce
  const handlePageSizeChange = React.useCallback(
    (value: string) => {
      // Use setTimeout to debounce the page size change
      setTimeout(() => {
        table.setPageSize(Number(value));
      }, 0);
    },
    [table]
  );

  return (
    <div className="flex flex-col items-center justify-between gap-4 border-t px-2 py-4 md:flex-row">
      <div className="flex-1 text-muted-foreground text-sm">
        {table.getFilteredSelectedRowModel().rows.length > 0 ? (
          <p>
            {table.getFilteredSelectedRowModel().rows.length} of {totalRowCount}{' '}
            row(s) selected.
          </p>
        ) : (
          <p>
            Showing {startItem} to {endItem} of {totalRowCount} row(s)
          </p>
        )}
      </div>

      <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-6">
        <div className="flex items-center gap-2">
          <p className="whitespace-nowrap font-medium text-sm">Rows per page</p>
          <Select
            value={`${table.getState().pagination.pageSize}`}
            onValueChange={handlePageSizeChange}
          >
            <SelectTrigger className="h-8 w-[70px]">
              <SelectValue placeholder={table.getState().pagination.pageSize} />
            </SelectTrigger>
            <SelectContent side="top">
              {pageSizeOptions.map((pageSize) => (
                <SelectItem key={pageSize} value={`${pageSize}`}>
                  {pageSize}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-center gap-2 md:justify-end">
          <div className="flex w-[100px] items-center justify-center font-medium text-sm">
            Page {table.getState().pagination.pageIndex + 1} of{' '}
            {table.getPageCount() || 1}
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => {
                requestAnimationFrame(() => table.setPageIndex(0));
              }}
              disabled={!table.getCanPreviousPage()}
            >
              <span className="sr-only">Go to first page</span>
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => {
                requestAnimationFrame(() => table.previousPage());
              }}
              disabled={!table.getCanPreviousPage()}
            >
              <span className="sr-only">Go to previous page</span>
              <ChevronLeftIcon className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => {
                requestAnimationFrame(() => table.nextPage());
              }}
              disabled={!table.getCanNextPage()}
            >
              <span className="sr-only">Go to next page</span>
              <ChevronRightIcon className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => {
                requestAnimationFrame(() =>
                  table.setPageIndex(table.getPageCount() - 1)
                );
              }}
              disabled={!table.getCanNextPage()}
            >
              <span className="sr-only">Go to last page</span>
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
