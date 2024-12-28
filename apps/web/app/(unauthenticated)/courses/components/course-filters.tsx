'use client';

import { useDebounce } from '@/hooks/use-debounce';
import { Input } from '@learnify/design-system/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@learnify/design-system/components/ui/select';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, useTransition } from 'react';

interface CourseFiltersProps {
  initialSort?: string;
}

export function CourseFilters({ initialSort = 'newest' }: CourseFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Local state for controlled inputs
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const debouncedSearch = useDebounce(search, 500);

  const createQueryString = useCallback(
    (params: Record<string, string>) => {
      const newSearchParams = new URLSearchParams(searchParams);
      Object.entries(params).forEach(([key, value]) => {
        if (value) {
          newSearchParams.set(key, value);
        } else {
          newSearchParams.delete(key);
        }
      });
      return newSearchParams.toString();
    },
    [searchParams]
  );

  // Handle search with debounce
  useEffect(() => {
    if (debouncedSearch !== searchParams.get('search')) {
      startTransition(() => {
        router.push(
          `?${createQueryString({
            search: debouncedSearch,
            page: debouncedSearch !== searchParams.get('search') ? '1' : '',
          })}`
        );
      });
    }
  }, [debouncedSearch, router, searchParams, createQueryString]);

  const handleSort = (value: string) => {
    startTransition(() => {
      router.push(`?${createQueryString({ sort: value, page: '1' })}`);
    });
  };

  return (
    <div className="flex flex-col gap-4 sm:w-72">
      <Input
        type="search"
        placeholder="Search courses..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        disabled={isPending}
      />
      <Select
        defaultValue={initialSort}
        onValueChange={handleSort}
        disabled={isPending}
      >
        <SelectTrigger>
          <SelectValue placeholder="Sort by" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="newest">Newest First</SelectItem>
          <SelectItem value="popular">Most Popular</SelectItem>
          <SelectItem value="price-low">Price: Low to High</SelectItem>
          <SelectItem value="price-high">Price: High to Low</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
