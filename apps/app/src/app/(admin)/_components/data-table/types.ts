import type { CourseLevel } from '@learnify/types/dist';
import type {
  ColumnDef,
  RowSelectionState,
  Updater,
} from '@tanstack/react-table';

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
}

// TODO: need to move this to @learnify/types
/**
 * User entity type definition based on Prisma schema
 */
export type User = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: 'ADMIN' | 'INSTRUCTOR' | 'STUDENT' | 'SUPPORT';
  isActive: boolean;
  emailVerified: boolean;
  bio?: string | null;
  headline?: string | null;
  website?: string | null;
  socialLinks?: Record<string, string> | null;
  createdAt: string;
  updatedAt: string;
  // Computed fields
  enrollmentCount: number;
  coursesCreated: number;
};

/**
 * Course entity type definition based on Prisma schema
 */
export type Course = {
  id: string;
  title: string;
  slug: string;
  subtitle?: string | null;
  description?: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  categoryId: string;
  categoryName: string;
  level: CourseLevel;
  language: string;
  price: number;
  salePrice?: number | null;
  salePriceEndDate?: string | null;
  durationSeconds: number;
  lessonCount: number;
  enrollmentCount: number;
  averageRating: number;
  reviewCount: number;
  creatorId: string;
  instructorName: string;
  thumbnailId?: string | null;
  thumbnailUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string | null;
  lastContentUpdateAt?: string | null;
};

/**
 * Category entity type definition based on Prisma schema
 */
export type Category = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  parentId?: string | null;
  parentName?: string | null;
  isActive: boolean;
  courseCount: number;
  createdAt: string;
  updatedAt: string;
};
