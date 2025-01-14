import { getUserProfile } from '@/app/actions/users/get-instructor-profile';
import { updateInstructorProfile } from '@/app/actions/users/update-instructor-profile';
import { useEffect, useState } from 'react';
import type { Instructor, InstructorProfileFormData } from '../types';

interface UseInstructorProfileProps {
  instructorId?: string;
}

interface UseInstructorProfileReturn {
  instructor: Instructor | null;
  loading: boolean;
  error: string | undefined;
  updateProfile: (data: InstructorProfileFormData) => Promise<void>;
}

export function useInstructorProfile({
  instructorId,
}: UseInstructorProfileProps): UseInstructorProfileReturn {
  const [instructor, setInstructor] = useState<Instructor | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    const loadInstructor = async () => {
      if (!instructorId) {
        setInstructor(null);
        return;
      }

      setLoading(true);
      setError(undefined);

      try {
        const response = await getUserProfile(instructorId);
        if (response.success && response.data) {
          setInstructor(response.data);
        } else {
          setError(
            response.error?.message || 'Failed to load instructor profile'
          );
        }
      } catch (error) {
        console.error('Error loading instructor:', error);
        setError('An unexpected error occurred while loading profile');
      } finally {
        setLoading(false);
      }
    };

    loadInstructor();
  }, [instructorId]);

  const updateProfile = async (data: InstructorProfileFormData) => {
    if (!instructor) {
      throw new Error('No instructor selected');
    }

    setLoading(true);
    setError(undefined);

    try {
      const response = await updateInstructorProfile(data);
      if (response.success) {
        setInstructor((prev) =>
          prev
            ? {
                ...prev,
                instructorProfile: {
                  ...prev.instructorProfile,
                  ...data,
                },
              }
            : null
        );
      } else {
        throw new Error(response.error?.message || 'Failed to update profile');
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'An unexpected error occurred';
      setError(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return { instructor, loading, error, updateProfile };
}
