'use client';

import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface AdminTableSkeletonProps {
  columnCount?: number;
  rowCount?: number;
  showAddButton?: boolean;
}

export function AdminTableSkeleton({
  columnCount = 6,
  rowCount = 10,
  showAddButton = false,
}: AdminTableSkeletonProps) {
  return (
    <div className="mx-auto w-full max-w-[100rem] space-y-6 p-4 md:p-6">
      {/* Header Section - matches your actual header */}
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-32 rounded-md" />
        {showAddButton && <Skeleton className="h-10 w-28 rounded-lg" />}
      </div>

      {/* Table Container - matches DataTable structure exactly */}
      <div className="rounded-xl border border-border/50 bg-card shadow-sm">
        <div className="space-y-4 p-6">
          {/* Toolbar Section - matches DataTableToolbar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-72 rounded-lg" />
              <Skeleton className="h-9 w-9 rounded-lg" />
            </div>
            <Skeleton className="h-9 w-20 rounded-lg" />
          </div>

          {/* Table - matches the nested table structure */}
          <div className="rounded-lg border border-border/50 bg-background/50">
            <Table>
              <TableHeader>
                <TableRow className="border-border/50 hover:bg-muted/30">
                  {Array.from({ length: columnCount }).map((_, index) => (
                    <TableHead key={index} className="h-12 font-medium">
                      <div className="flex items-center gap-2">
                        <Skeleton
                          className="h-4 rounded-md"
                          style={{
                            width:
                              index === 0
                                ? '20px'
                                : index === columnCount - 1
                                  ? '60px'
                                  : `${80 + index * 20}px`,
                          }}
                        />
                        {index < columnCount - 1 && (
                          <Skeleton className="h-3 w-3 rounded-sm" />
                        )}
                      </div>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: rowCount }).map((_, rowIndex) => (
                  <TableRow
                    key={rowIndex}
                    className="border-border/30 transition-colors hover:bg-muted/20"
                  >
                    {Array.from({ length: columnCount }).map((_, colIndex) => (
                      <TableCell key={colIndex} className="py-4">
                        <div className="flex items-center gap-3">
                          {colIndex === 0 && (
                            <Skeleton className="h-4 w-4 rounded-sm" />
                          )}
                          <div className="flex-1 space-y-2">
                            <Skeleton
                              className="h-4 rounded-md"
                              style={{
                                width:
                                  colIndex === 0
                                    ? '20px'
                                    : colIndex === columnCount - 1
                                      ? '32px'
                                      : `${60 + colIndex * 25}px`,
                              }}
                            />
                            {(colIndex === 1 || colIndex === 2) && (
                              <Skeleton
                                className="h-3 rounded-md opacity-60"
                                style={{ width: `${40 + colIndex * 15}px` }}
                              />
                            )}
                          </div>
                          {colIndex === columnCount - 1 && (
                            <Skeleton className="ml-auto h-8 w-8 rounded-md" />
                          )}
                        </div>
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination - matches DataTablePagination */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <Skeleton className="h-4 w-16 rounded-md" />
              <Skeleton className="h-4 w-8 rounded-md" />
              <Skeleton className="h-4 w-4 rounded-md" />
              <Skeleton className="h-4 w-12 rounded-md" />
              <Skeleton className="h-4 w-16 rounded-md" />
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-20 rounded-md" />
                <Skeleton className="h-8 w-16 rounded-lg" />
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-8 rounded-md" />
                <Skeleton className="h-4 w-4 rounded-md" />
                <Skeleton className="h-4 w-4 rounded-md" />
                <div className="ml-2 flex items-center gap-1">
                  <Skeleton className="h-8 w-8 rounded-md" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
