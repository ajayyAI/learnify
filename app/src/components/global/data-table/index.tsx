'use client';

import {
  type ColumnFiltersState,
  type OnChangeFn,
  type PaginationState,
  type SortingState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import React from 'react';

import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Table as UITable,
} from '@/components/ui/table';

import { cn } from '@/lib/utils';
import { DataTablePagination } from './data-table-pagination';
import { DataTableSkeleton } from './data-table-skeleton';
import { DataTableToolbar } from './data-table-toolbar';
import { DataTableViewOptions } from './data-table-view-options';
import type { DataTableProps } from './types';

//biome-ignore lint/complexity/noExcessiveCognitiveComplexity:no
export function DataTable<TData, TValue>({
  columns,
  data,
  title,
  description,
  filter,
  enableRowSelection = false,
  rowSelection,
  onRowSelectionChange,
  serverConfig,
  isLoading = false,
  loadingRowCount = 5,
  emptyStateMessage = 'No results found.',
  className,
  error,
  onRetry,
}: DataTableProps<TData, TValue>) {
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});

  // Use internal row selection state if not controlled
  const [internalRowSelection, setInternalRowSelection] = React.useState({});
  const currentRowSelection = rowSelection ?? internalRowSelection;
  const handleRowSelectionChange =
    onRowSelectionChange ?? setInternalRowSelection;

  // Determine if we're using server-side operations
  const isServerSide = !!serverConfig;

  // Memoize columns to prevent unnecessary re-renders
  const memoizedColumns = React.useMemo(() => {
    if (!enableRowSelection) {
      return columns.filter((column) => column.id !== 'select');
    }
    return columns;
  }, [columns, enableRowSelection]);

  // Configure table state
  const tableState = React.useMemo(() => {
    const state: {
      columnFilters: ColumnFiltersState;
      columnVisibility: VisibilityState;
      rowSelection: Record<string, boolean>;
      pagination?: PaginationState;
      sorting?: SortingState;
    } = {
      columnFilters,
      columnVisibility,
      rowSelection: currentRowSelection,
    };

    if (isServerSide) {
      state.pagination = {
        pageIndex: serverConfig.pagination.pageIndex,
        pageSize: serverConfig.pagination.pageSize,
      };
      state.sorting = serverConfig.sorting || [];
    }

    return state;
  }, [
    columnFilters,
    columnVisibility,
    currentRowSelection,
    isServerSide,
    serverConfig,
  ]);

  // Create proper handlers for server-side operations
  const handlePaginationChange: OnChangeFn<PaginationState> = React.useCallback(
    (updaterOrValue) => {
      if (isServerSide && serverConfig.onPaginationChange) {
        const newPagination =
          typeof updaterOrValue === 'function'
            ? updaterOrValue({
                pageIndex: serverConfig.pagination.pageIndex,
                pageSize: serverConfig.pagination.pageSize,
              })
            : updaterOrValue;
        serverConfig.onPaginationChange(newPagination);
      }
    },
    [isServerSide, serverConfig]
  );

  const handleSortingChange: OnChangeFn<SortingState> = React.useCallback(
    (updaterOrValue) => {
      if (isServerSide && serverConfig.onSortingChange) {
        const newSorting =
          typeof updaterOrValue === 'function'
            ? updaterOrValue(serverConfig.sorting || [])
            : updaterOrValue;
        serverConfig.onSortingChange(newSorting);
      }
    },
    [isServerSide, serverConfig]
  );

  const table = useReactTable({
    data,
    columns: memoizedColumns,
    state: tableState,

    // Server-side configuration
    ...(isServerSide && {
      pageCount: serverConfig.pagination.totalPages,
      manualPagination: true,
      manualSorting: !!serverConfig.onSortingChange,
      onPaginationChange: handlePaginationChange,
      onSortingChange: handleSortingChange,
    }),

    // Row selection
    enableRowSelection,
    onRowSelectionChange: handleRowSelectionChange,

    // Column management
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,

    // Table models
    getCoreRowModel: getCoreRowModel(),
    ...(!isServerSide && {
      getPaginationRowModel: getPaginationRowModel(),
      getSortedRowModel: getSortedRowModel(),
      getFilteredRowModel: getFilteredRowModel(),
    }),
  });

  // Show error state
  if (error) {
    return (
      <div className={cn('space-y-6', className)}>
        {(title || description) && (
          <div className="space-y-2">
            {title && (
              <h2 className="font-bold text-2xl tracking-tight">{title}</h2>
            )}
            {description && (
              <p className="text-muted-foreground">{description}</p>
            )}
          </div>
        )}
        <div className="rounded-xl border border-border/50 bg-card shadow-sm">
          <div className="flex flex-col items-center justify-center space-y-4 p-8">
            <div className="text-4xl opacity-20">⚠️</div>
            <div className="text-center">
              <p className="font-medium text-destructive">
                {error.message || 'Something went wrong'}
              </p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-2 text-muted-foreground text-sm underline hover:text-foreground"
                >
                  Try again
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show loading state
  if (isLoading) {
    return (
      <div className={cn('space-y-6', className)}>
        {(title || description) && (
          <div className="space-y-2">
            {title && (
              <h2 className="font-bold text-2xl tracking-tight">{title}</h2>
            )}
            {description && (
              <p className="text-muted-foreground">{description}</p>
            )}
          </div>
        )}
        <div className="rounded-xl border border-border/50 bg-card shadow-sm">
          <DataTableSkeleton
            columnCount={columns.length}
            rowCount={loadingRowCount}
            showFilter={!!filter}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={cn('space-y-6', className)}>
      {(title || description) && (
        <div className="space-y-2">
          {title && (
            <h2 className="font-bold text-2xl tracking-tight">{title}</h2>
          )}
          {description && (
            <p className="text-muted-foreground">{description}</p>
          )}
        </div>
      )}

      <div className="rounded-xl border border-border/50 bg-card shadow-sm">
        <div className="space-y-4 p-6">
          <div className="flex items-center justify-between">
            {filter && <DataTableToolbar table={table} filter={filter} />}
            <DataTableViewOptions table={table} />
          </div>

          <div className="rounded-lg border border-border/50 bg-background/50">
            <UITable>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow
                    key={headerGroup.id}
                    className="border-border/50 hover:bg-muted/30"
                  >
                    {headerGroup.headers.map((header) => {
                      return (
                        <TableHead
                          key={header.id}
                          colSpan={header.colSpan}
                          className="h-12 font-medium"
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                        </TableHead>
                      );
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && 'selected'}
                      className="border-border/30 transition-colors hover:bg-muted/20"
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id} className="py-4">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      className="h-32 text-center text-muted-foreground"
                      colSpan={columns.length}
                    >
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <div className="text-4xl opacity-20">📋</div>
                        <p className="text-sm">{emptyStateMessage}</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </UITable>
          </div>

          <DataTablePagination table={table} serverConfig={serverConfig} />
        </div>
      </div>
    </div>
  );
}
