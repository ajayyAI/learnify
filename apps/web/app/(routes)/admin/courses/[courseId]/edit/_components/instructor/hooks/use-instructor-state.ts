import { getInstructorProfile } from '@/app/(server)/actions/users';
import type { InstructorSearchResult } from '@learnify/types';
import { useCallback, useEffect, useState } from 'react';

interface UseInstructorStateProps {
  courseId: string;
  instructorIds: string[];
}

interface UseInstructorStateReturn {
  instructors: Record<string, InstructorSearchResult>;
  loading: Record<string, boolean>;
  error: Record<string, string | null>;
  loadInstructor: (instructorId: string) => Promise<void>;
}

export function useInstructorState({
  courseId,
  instructorIds,
}: UseInstructorStateProps): UseInstructorStateReturn {
  const [instructors, setInstructors] = useState<
    Record<string, InstructorSearchResult>
  >({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<Record<string, string | null>>({});

  const loadInstructor = useCallback(
    async (instructorId: string) => {
      if (!instructorId || loading[instructorId]) return;

      setLoading((prev) => ({ ...prev, [instructorId]: true }));
      setError((prev) => ({ ...prev, [instructorId]: null }));

      try {
        const response = await getInstructorProfile(instructorId);

        if (response.success && response.data) {
          setInstructors((prev) => ({
            ...prev,
            [instructorId]: response.data as InstructorSearchResult,
          }));
        } else {
          setError((prev) => ({
            ...prev,
            [instructorId]:
              response.error?.message || 'Failed to load instructor',
          }));
        }
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Error loading instructor:', error);
        setError((prev) => ({
          ...prev,
          [instructorId]: 'An unexpected error occurred',
        }));
      } finally {
        setLoading((prev) => ({ ...prev, [instructorId]: false }));
      }
    },
    [loading]
  );

  // Load all instructors on mount or when instructorIds change
  useEffect(() => {
    instructorIds.forEach((id) => {
      if (!instructors[id] && !loading[id]) {
        loadInstructor(id);
      }
    });
  }, [instructorIds, instructors, loading, loadInstructor]);

  // Persist instructor data in sessionStorage
  useEffect(() => {
    const key = `course_${courseId}_instructors`;
    if (Object.keys(instructors).length > 0) {
      sessionStorage.setItem(key, JSON.stringify(instructors));
    }
  }, [courseId, instructors]);

  // Load persisted instructor data on mount
  useEffect(() => {
    const key = `course_${courseId}_instructors`;
    const persisted = sessionStorage.getItem(key);
    if (persisted) {
      try {
        const parsed = JSON.parse(persisted);
        setInstructors(parsed);
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Error parsing persisted instructor data:', error);
      }
    }
  }, [courseId]);

  return {
    instructors,
    loading,
    error,
    loadInstructor,
  };
}
