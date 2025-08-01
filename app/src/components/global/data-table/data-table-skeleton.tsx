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

interface DataTableSkeletonProps {
  columnCount: number;
  rowCount?: number;
  showFilter?: boolean;
}

export function DataTableSkeleton({
  columnCount,
  rowCount = 5,
  showFilter = false,
}: DataTableSkeletonProps) {
  // Generate varied widths for more realistic skeleton
  const getRandomWidth = (min: number, max: number) => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  // Generate consistent widths for each column to avoid layout shift
  const columnWidths = Array.from({ length: columnCount }, (_, index) => {
    if (index === 0) return 80; // Checkbox column
    if (index === columnCount - 1) return 60; // Actions column
    return getRandomWidth(100, 180);
  });

  return (
    <div className="space-y-6 p-6">
      {/* Toolbar skeleton */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {showFilter && (
            <div className="flex items-center gap-2">
              <Skeleton className="h-9 w-72 rounded-lg" />
              <Skeleton className="h-9 w-9 rounded-lg" />
            </div>
          )}
        </div>
        <Skeleton className="h-9 w-20 rounded-lg" />
      </div>

      {/* Table skeleton */}
      <div className="overflow-hidden rounded-lg border border-border/50 bg-background/50">
        <Table>
          <TableHeader>
            <TableRow className="border-border/50 bg-muted/30">
              {Array.from({ length: columnCount }).map((_, index) => (
                <TableHead key={index} className="h-12 px-4">
                  <div className="flex items-center gap-2">
                    <Skeleton
                      className="h-4 rounded-md"
                      style={{ width: `${columnWidths[index]}px` }}
                    />
                    {index < 3 && <Skeleton className="h-3 w-3 rounded-sm" />}
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: rowCount }).map((_, rowIndex) => (
              <TableRow key={rowIndex} className="border-border/30">
                {Array.from({ length: columnCount }).map((_, colIndex) => (
                  <TableCell key={colIndex} className="h-16 px-4">
                    <div className="flex items-center gap-3">
                      {colIndex === 0 && (
                        <Skeleton className="h-4 w-4 rounded-sm" />
                      )}
                      <div className="flex-1 space-y-2">
                        <Skeleton
                          className="h-4 rounded-md"
                          style={{
                            width: `${Math.max(60, columnWidths[colIndex] * 0.7)}px`,
                          }}
                        />
                        {(colIndex === 1 || colIndex === columnCount - 2) && (
                          <Skeleton
                            className="h-3 rounded-md opacity-60"
                            style={{
                              width: `${Math.max(40, columnWidths[colIndex] * 0.5)}px`,
                            }}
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

      {/* Pagination skeleton */}
      <div className="flex items-center justify-between border-border/30 border-t px-2 py-4">
        <div className="flex items-center gap-2">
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
  );
}
