import type {
  ColumnDef,
  PaginationState,
  RowSelectionState,
  SortingState,
  Updater,
} from '@tanstack/react-table';
import type React from 'react';

/**
 * Standardized pagination state that aligns with API responses
 */
export interface TablePaginationState {
  pageIndex: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

/**
 * Server-side table configuration
 */
export interface ServerTableConfig {
  pagination: TablePaginationState;
  onPaginationChange: (pagination: PaginationState) => void;
  sorting?: SortingState;
  onSortingChange?: (sorting: SortingState) => void;
}

/**
 * Filter configuration for the table
 */
export interface TableFilterConfig {
  key: string;
  placeholder?: string;
  options?: Array<{
    label: string;
    value: string;
    options: Array<{ label: string; value: string }>;
  }>;
}

/**
 * Base props for all data table implementations
 */
export interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];

  // Display options
  title?: string;
  description?: string;

  // Filtering
  filter?: TableFilterConfig;

  // Row selection
  enableRowSelection?: boolean;
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: (selection: Updater<RowSelectionState>) => void;

  // Server-side operations
  serverConfig?: ServerTableConfig;

  // Loading and empty states
  isLoading?: boolean;
  loadingRowCount?: number;
  emptyStateMessage?: string;

  // Styling
  className?: string;

  // Error handling
  error?: Error | null;
  onRetry?: () => void;
}

/**
 * Action definition for row actions dropdown
 */
export interface TableRowAction<TData> {
  label: string;
  icon?: React.ReactNode;
  onClick: (data: TData) => void;
  disabled?: (data: TData) => boolean;
  variant?: 'default' | 'destructive';
  showSeparatorAfter?: boolean;
  tooltip?: string | ((data: TData) => string);
}

/**
 * Hook for managing table state with URL synchronization
 */
export interface UseTableStateOptions {
  initialPage?: number;
  initialSize?: number;
  enableUrlSync?: boolean;
  basePath?: string;
}
