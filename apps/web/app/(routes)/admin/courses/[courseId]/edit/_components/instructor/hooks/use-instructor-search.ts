import { searchInstructors } from '@/app/(server)/actions/users';
import { useDebounce } from '@/hooks/use-debounce';
import type { InstructorSearchResult } from '@learnify/types';
import { ErrorCode } from '@learnify/types';
import { useCallback, useEffect, useState } from 'react';

interface UseInstructorSearchReturn {
  instructors: InstructorSearchResult[];
  loading: boolean;
  error: string | null;
  setSearchQuery: (query: string) => void;
  pagination: {
    total: number;
    page: number;
    limit: number;
  };
}

export function useInstructorSearch(
  debounceMs = 300
): UseInstructorSearchReturn {
  const [searchQuery, setSearchQuery] = useState('');
  const [instructors, setInstructors] = useState<InstructorSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
  });

  const debouncedSearch = useDebounce(searchQuery, debounceMs);

  const getInstructors = useCallback(async (query: string) => {
    if (!query || query.trim().length === 0) {
      setInstructors([]);
      setPagination({ total: 0, page: 1, limit: 10 });
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await searchInstructors({
        query: query.trim(),
      });

      if (response.success && response.data) {
        setInstructors(response.data.items);
        setPagination({
          total: response.data.total,
          page: response.data.page,
          limit: response.data.limit,
        });
      } else {
        const errorMessage =
          response.error?.message ||
          (response.error?.code === ErrorCode.NOT_FOUND
            ? 'No instructors found'
            : 'Failed to search instructors');
        setError(errorMessage);
        setInstructors([]);
        setPagination({ total: 0, page: 1, limit: 10 });
      }
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Error searching instructors:', error);
      setError('An unexpected error occurred while searching');
      setInstructors([]);
      setPagination({ total: 0, page: 1, limit: 10 });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getInstructors(debouncedSearch);
  }, [debouncedSearch, getInstructors]);

  return {
    instructors,
    loading,
    error,
    setSearchQuery,
    pagination,
  };
}
