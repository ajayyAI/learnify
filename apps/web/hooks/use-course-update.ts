import type { EditCourseFormValues } from '@/app/(routes)/admin/courses/[courseId]/edit/schema';
import { updateCourse } from '@/app/(server)/actions/course/admin';
import type { Course } from '@learnify/types';
import { useCallback, useRef, useState } from 'react';

interface UseCourseUpdateOptions {
  courseId: string;
  onSuccess?: (data: Course | undefined) => void;
  onError?: (error: Error) => void;
}

export function useCourseUpdate({
  courseId,
  onSuccess,
  onError,
}: UseCourseUpdateOptions) {
  const [isUpdating, setIsUpdating] = useState(false);
  const pendingUpdateRef = useRef<NodeJS.Timeout | null>(null);
  const updateQueueRef = useRef<Partial<EditCourseFormValues>[]>([]);

  const handleUpdateCourse = useCallback(
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    async (values: Partial<EditCourseFormValues>) => {
      try {
        if (pendingUpdateRef.current) {
          clearTimeout(pendingUpdateRef.current);
          // Queue the update if there's a pending one
          updateQueueRef.current.push(values);
          return null;
        }

        setIsUpdating(true);

        const response = await updateCourse(courseId, values);

        if (!response.success) {
          const error = new Error(
            response.error?.message || 'Failed to update course'
          );
          // Only throw for critical errors
          if (
            response.error?.code === 'UNAUTHORIZED' ||
            response.error?.code === 'NETWORK_ERROR'
          ) {
            throw error;
          }
          // biome-ignore lint/suspicious/noConsole: <explanation>
          console.warn('Validation warning:', error.message);
          return null;
        }

        onSuccess?.(response.data);

        // Process any queued updates
        if (updateQueueRef.current.length > 0) {
          const nextUpdate = updateQueueRef.current.shift();
          if (nextUpdate) {
            pendingUpdateRef.current = setTimeout(() => {
              // biome-ignore lint/complexity/noVoid: <explanation>
              void handleUpdateCourse(nextUpdate);
            }, 100);
          }
        }

        return response.data;
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Update error:', error);
        onError?.(error as Error);
        return null;
      } finally {
        setIsUpdating(false);
      }
    },
    [courseId, onSuccess, onError]
  );

  const cleanup = useCallback(() => {
    if (pendingUpdateRef.current) {
      clearTimeout(pendingUpdateRef.current);
    }
    updateQueueRef.current = [];
  }, []);

  return {
    isUpdating,
    handleUpdateCourse,
    cleanup,
  };
}
