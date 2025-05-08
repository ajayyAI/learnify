import type {
  ColumnDef,
  PaginationState,
  RowSelectionState,
  SortingState,
  Updater,
} from '@tanstack/react-table';

/**
 * Server pagination configuration
 */
export interface ServerPaginationState {
  /** Total number of pages */
  pageCount: number;
  /** Current page index (0-based) */
  pageIndex: number;
  /** Number of items per page */
  pageSize: number;
  /** Total number of items across all pages */
  totalItems: number;
}

/**
 * Base properties for all data table implementations
 */
export interface DataTableProps<TData, TValue> {
  /** Column definitions for the table */
  columns: ColumnDef<TData, TValue>[];
  /** Data to be displayed in the table */
  data: TData[];
  /** Optional key to use for filtering (must match a column accessor) */
  filterKey?: string;
  /** Placeholder text for the filter input */
  filterPlaceholder?: string;
  /** Optional title for the table */
  title?: string;
  /** Optional description for the table */
  description?: string;
  /** Number of items to show per page */
  pageSize?: number;
  /** Whether to show the row selection checkbox */
  showRowSelection?: boolean;
  /** Callback for when rows are selected */
  onRowSelectionChange?: (selectedRows: Updater<RowSelectionState>) => void;
  /** Server pagination state for server-side pagination */
  serverPagination?: ServerPaginationState;
  /** Callback for when pagination changes */
  onPaginationChange?: (pagination: PaginationState) => void;
  /** Sorting state for the table */
  sorting?: SortingState;
  /** Callback for when sorting changes */
  onSortingChange?: (updater: Updater<SortingState>) => void;
}
