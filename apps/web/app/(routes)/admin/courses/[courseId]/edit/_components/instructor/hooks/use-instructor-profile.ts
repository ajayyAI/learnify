import { getInstructorProfile } from '@/app/(server)/actions/users';
import type { InstructorSearchResult } from '@learnify/types';
import { ErrorCode } from '@learnify/types';
import { useCallback, useEffect, useState } from 'react';

interface UseInstructorProfileProps {
  instructorId?: string;
}

interface UseInstructorProfileReturn {
  instructor: InstructorSearchResult | null;
  loading: boolean;
  error: string | null;
  loadInstructor: () => Promise<void>;
}

export function useInstructorProfile({
  instructorId,
}: UseInstructorProfileProps): UseInstructorProfileReturn {
  const [instructor, setInstructor] = useState<InstructorSearchResult | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadInstructor = useCallback(async () => {
    if (!instructorId) {
      setInstructor(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await getInstructorProfile(instructorId);

      if (response.success && response.data) {
        setInstructor(response.data);
      } else {
        const errorMessage =
          response.error?.message ||
          (response.error?.code === ErrorCode.NOT_FOUND
            ? 'Instructor not found'
            : 'Failed to load instructor');
        setError(errorMessage);
        setInstructor(null);
      }
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Error loading instructor:', error);
      setError('An unexpected error occurred while loading profile');
      setInstructor(null);
    } finally {
      setLoading(false);
    }
  }, [instructorId]);

  useEffect(() => {
    loadInstructor();
  }, [loadInstructor]);

  return {
    instructor,
    loading,
    error,
    loadInstructor,
  };
}
