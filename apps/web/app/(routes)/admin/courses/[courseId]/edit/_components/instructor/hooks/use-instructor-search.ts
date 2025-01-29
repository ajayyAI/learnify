'use client';

import { searchInstructors } from '@/app/(server)/actions/users';
import { useDebounce } from '@/hooks/use-debounce';
import type { InstructorSearchResult } from '@learnify/types';
import { useCallback, useEffect, useState } from 'react';

interface UseInstructorSearchReturn {
  instructors: InstructorSearchResult[];
  loading: boolean;
  error: string | null;
  setSearchQuery: (query: string) => void;
}

export function useInstructorSearch(): UseInstructorSearchReturn {
  const [instructors, setInstructors] = useState<InstructorSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  const fetchInstructors = useCallback(async (query: string) => {
    // Don't search if query is empty or too short
    if (!query || query.length < 2) {
      setInstructors([]);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await searchInstructors({ query });

      if (response.success && response.data) {
        setInstructors(response.data.items);
        if (response.data.items.length === 0) {
          setError('No instructors found');
        }
      } else {
        setError(response.error?.message || 'Failed to search instructors');
        setInstructors([]);
      }
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Error searching instructors:', error);
      setError('An unexpected error occurred');
      setInstructors([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Search when query changes
  useEffect(() => {
    fetchInstructors(debouncedSearchQuery);
  }, [debouncedSearchQuery, fetchInstructors]);

  return {
    instructors,
    loading,
    error,
    setSearchQuery,
  };
}
