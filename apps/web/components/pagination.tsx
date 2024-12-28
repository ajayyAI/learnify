'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  MoreHorizontalIcon,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

interface PaginationProps {
  page: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export function Pagination({
  page,
  totalPages,
  hasNextPage,
  hasPreviousPage,
}: PaginationProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const createPageURL = (pageNumber: number | string) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', pageNumber.toString());
    return `?${params.toString()}`;
  };

  const handlePageChange = (pageNumber: number) => {
    router.push(createPageURL(pageNumber));
  };

  // Generate page numbers to show
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  const getPageNumbers = () => {
    const pageNumbers: Array<number | string> = [];
    const showPages = 5; // Number of pages to show

    if (totalPages <= showPages) {
      // Show all pages if total pages is less than or equal to showPages
      for (let i = 1; i <= totalPages; i++) {
        pageNumbers.push(i);
      }
    } else {
      // Always show first page
      pageNumbers.push(1);

      // Calculate start and end of middle pages
      let start = Math.max(2, page - 1);
      let end = Math.min(totalPages - 1, page + 1);

      // Adjust if at the start
      if (page <= 3) {
        end = 4;
      }

      // Adjust if at the end
      if (page >= totalPages - 2) {
        start = totalPages - 3;
      }

      // Add ellipsis after first page if needed
      if (start > 2) {
        pageNumbers.push('...');
      }

      // Add middle pages
      for (let i = start; i <= end; i++) {
        pageNumbers.push(i);
      }

      // Add ellipsis before last page if needed
      if (end < totalPages - 1) {
        pageNumbers.push('...');
      }

      // Always show last page
      pageNumbers.push(totalPages);
    }

    return pageNumbers;
  };

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="outline"
        size="icon"
        onClick={() => handlePageChange(page - 1)}
        disabled={!hasPreviousPage}
      >
        <ChevronLeftIcon className="h-4 w-4" />
      </Button>

      {getPageNumbers().map((pageNumber, index) => {
        if (pageNumber === '...') {
          return (
            <Button
              key={`ellipsis-${index}`}
              variant="ghost"
              size="icon"
              disabled
            >
              <MoreHorizontalIcon className="h-4 w-4" />
            </Button>
          );
        }

        return (
          <Button
            key={pageNumber}
            variant={page === pageNumber ? 'default' : 'outline'}
            onClick={() => handlePageChange(pageNumber as number)}
          >
            {pageNumber}
          </Button>
        );
      })}

      <Button
        variant="outline"
        size="icon"
        onClick={() => handlePageChange(page + 1)}
        disabled={!hasNextPage}
      >
        <ChevronRightIcon className="h-4 w-4" />
      </Button>
    </div>
  );
}
