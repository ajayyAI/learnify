'use client';

import {
  type ColumnFiltersState,
  type OnChangeFn,
  type PaginationState,
  type SortingState,
  type Updater,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import * as React from 'react';

import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Table as UITable,
} from '@learnify/design-system/components/ui/table';

import { DataTablePagination } from './data-table-pagination';
import { DataTableToolbar } from './data-table-toolbar';
import { DataTableViewOptions } from './data-table-view-options';
import type { DataTableProps, ServerPaginationState } from './types';

export function DataTable<TData, TValue>({
  columns,
  data,
  filterKey,
  filterPlaceholder = 'Search...',
  title,
  description,
  pageSize = 10,
  showRowSelection = true,
  onRowSelectionChange,
  serverPagination,
  onPaginationChange,
  sorting: externalSorting,
  onSortingChange,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>(
    externalSorting || []
  );
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});

  // Store previous server pagination to avoid unnecessary updates
  const prevServerPaginationRef = React.useRef<
    ServerPaginationState | undefined
  >(undefined);

  // Initialize pagination state from server or default values
  const [paginationState, setPaginationState] = React.useState<PaginationState>(
    {
      pageIndex: serverPagination?.pageIndex ?? 0,
      pageSize: serverPagination?.pageSize ?? pageSize,
    }
  );

  // Handle pagination changes internally without triggering parent updates
  const handlePaginationChange: OnChangeFn<PaginationState> = React.useCallback(
    (updaterOrValue) => {
      // Handle both function updater and direct value
      const updatedPagination =
        typeof updaterOrValue === 'function'
          ? updaterOrValue(paginationState)
          : updaterOrValue;

      setPaginationState(updatedPagination);

      // Only notify parent if this is a user-initiated change, not from server prop updates
      if (onPaginationChange) {
        const currentServerPagination = prevServerPaginationRef.current;

        // Check if this update was triggered by a server pagination change
        const isServerUpdate =
          currentServerPagination?.pageIndex === updatedPagination.pageIndex &&
          currentServerPagination?.pageSize === updatedPagination.pageSize;

        if (!isServerUpdate) {
          onPaginationChange(updatedPagination);
        }
      }
    },
    [onPaginationChange, paginationState]
  );

  // Update internal state when server pagination changes, but avoid infinite loops
  React.useEffect(() => {
    if (!serverPagination) return;

    // Skip update if values haven't changed
    if (
      prevServerPaginationRef.current?.pageIndex ===
        serverPagination.pageIndex &&
      prevServerPaginationRef.current?.pageSize === serverPagination.pageSize
    ) {
      return;
    }

    // Update the ref to the current server pagination
    prevServerPaginationRef.current = serverPagination;

    // Update internal state without triggering the callback
    setPaginationState({
      pageIndex: serverPagination.pageIndex,
      pageSize: serverPagination.pageSize,
    });
  }, [serverPagination]);

  // Memoize data to prevent unnecessary re-renders
  const memoizedData = React.useMemo(() => data, [data]);

  // Memoize columns to prevent unnecessary re-renders
  const memoizedColumns = React.useMemo(() => {
    if (!showRowSelection) {
      return columns.filter((column) => column.id !== 'select');
    }
    return columns;
  }, [columns, showRowSelection]);

  // Add a handler for sorting changes
  const handleSortingChange = React.useCallback(
    (updater: Updater<SortingState>) => {
      setSorting(updater);
      if (onSortingChange) {
        onSortingChange(updater);
      }
    },
    [onSortingChange]
  );

  // Update the useReactTable call to use the handler
  const table = useReactTable({
    data: memoizedData,
    columns: memoizedColumns,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
      pagination: paginationState,
    },
    pageCount: serverPagination?.pageCount ?? -1,
    manualPagination: !!serverPagination, // Enable manual pagination when server pagination is provided
    enableRowSelection: showRowSelection,
    onRowSelectionChange: (updatedRowSelection) => {
      setRowSelection(updatedRowSelection);
      onRowSelectionChange?.(updatedRowSelection);
    },
    onPaginationChange: handlePaginationChange,
    onSortingChange: handleSortingChange,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <div className="space-y-4 p-2 sm:p-4">
      {(title || description) && (
        <div className="space-y-1">
          {title && (
            <h2 className="font-bold text-2xl tracking-tight">{title}</h2>
          )}
          {description && (
            <p className="text-muted-foreground">{description}</p>
          )}
        </div>
      )}

      <div className="flex items-center justify-between">
        {filterKey && (
          <DataTableToolbar
            table={table}
            filterKey={filterKey}
            filterPlaceholder={filterPlaceholder}
          />
        )}
        <DataTableViewOptions table={table} />
      </div>

      <div className="rounded-md border">
        <UITable>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id} colSpan={header.colSpan}>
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
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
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
                  className="h-24 text-center"
                  colSpan={columns.length}
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </UITable>
      </div>

      <DataTablePagination
        table={table}
        totalItems={serverPagination?.totalItems}
      />
    </div>
  );
}
