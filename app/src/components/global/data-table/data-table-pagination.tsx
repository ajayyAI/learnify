'use client';

import type { Table } from '@tanstack/react-table';
import React from 'react';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';

import type { ServerTableConfig, TablePaginationState } from './types';

interface DataTablePaginationProps<TData> {
  table: Table<TData>;
  pageSizeOptions?: number[];
  serverConfig?: ServerTableConfig;
}

const calculatePaginationInfo = (pagination: TablePaginationState) => {
  const { pageIndex, pageSize, totalItems } = pagination;
  const startItem = totalItems === 0 ? 0 : pageIndex * pageSize + 1;
  const endItem = Math.min((pageIndex + 1) * pageSize, totalItems);

  return {
    startItem,
    endItem,
    totalItems,
    currentPage: pageIndex + 1,
    totalPages: pagination.totalPages,
  };
};

export function DataTablePagination<TData>({
  table,
  pageSizeOptions = [10, 20, 30, 50, 100],
  serverConfig,
}: DataTablePaginationProps<TData>) {
  // Calculate pagination info
  const paginationInfo = React.useMemo(() => {
    if (serverConfig) {
      return calculatePaginationInfo(serverConfig.pagination);
    }

    // Client-side pagination
    const { pageIndex, pageSize } = table.getState().pagination;
    const totalItems = table.getFilteredRowModel().rows.length;
    const startItem = totalItems === 0 ? 0 : pageIndex * pageSize + 1;
    const endItem = Math.min((pageIndex + 1) * pageSize, totalItems);

    return {
      startItem,
      endItem,
      totalItems,
      currentPage: pageIndex + 1,
      totalPages: table.getPageCount(),
    };
  }, [serverConfig, table]);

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
    <div className="flex flex-col items-center justify-between gap-4 border-border/30 border-t px-2 py-4 md:flex-row">
      <div className="flex-1 text-muted-foreground text-sm">
        {table.getFilteredSelectedRowModel().rows.length > 0 ? (
          <p className="font-medium">
            {table.getFilteredSelectedRowModel().rows.length} of{' '}
            {paginationInfo.totalItems} row(s) selected.
          </p>
        ) : (
          <p>
            Showing{' '}
            <span className="font-medium text-foreground">
              {paginationInfo.startItem}
            </span>{' '}
            to{' '}
            <span className="font-medium text-foreground">
              {paginationInfo.endItem}
            </span>{' '}
            of{' '}
            <span className="font-medium text-foreground">
              {paginationInfo.totalItems}
            </span>{' '}
            row(s)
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
          <div className="flex w-[100px] items-center justify-center font-medium text-muted-foreground text-sm">
            Page{' '}
            <span className="text-foreground">
              {paginationInfo.currentPage}
            </span>{' '}
            of{' '}
            <span className="text-foreground">{paginationInfo.totalPages}</span>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 rounded-md p-0"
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
              size="sm"
              className="h-8 w-8 rounded-md p-0"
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
              size="sm"
              className="h-8 w-8 rounded-md p-0"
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
              size="sm"
              className="h-8 w-8 rounded-md p-0"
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
