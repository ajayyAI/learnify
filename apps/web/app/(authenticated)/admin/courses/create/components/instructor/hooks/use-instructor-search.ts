import { searchUsers } from '@/app/actions/users/search-users';
import { useDebounce } from '@/hooks/use-debounce';
import { useEffect, useState } from 'react';
import type { Instructor } from '../types';

interface UseInstructorSearchProps {
  initialQuery?: string;
  debounceMs?: number;
}

interface UseInstructorSearchReturn {
  instructors: Instructor[];
  loading: boolean;
  error: string | null;
  setSearchQuery: (query: string) => void;
}

export function useInstructorSearch({
  initialQuery = '',
  debounceMs = 300,
}: UseInstructorSearchProps = {}): UseInstructorSearchReturn {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debouncedSearch = useDebounce(searchQuery, debounceMs);

  useEffect(() => {
    const searchInstructors = async () => {
      if (!debouncedSearch || debouncedSearch.trim().length === 0) {
        setInstructors([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await searchUsers({ query: debouncedSearch.trim() });
        if (response.success && response.data?.items) {
          setInstructors(response.data.items);
        } else {
          setError(response.error?.message || 'Failed to search instructors');
        }
      } catch (error) {
        console.error('Error searching instructors:', error);
        setError('An unexpected error occurred while searching');
      } finally {
        setLoading(false);
      }
    };

    searchInstructors();
  }, [debouncedSearch]);

  return { instructors, loading, error, setSearchQuery };
}
