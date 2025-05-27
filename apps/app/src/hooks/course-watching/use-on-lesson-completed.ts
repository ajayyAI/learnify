'use client';
import { useEffect } from 'react';
import { useProgressStore } from './progress-tracking/store';

export function useOnLessonCompleted(courseId: string, onComplete: () => void) {
  useEffect(() => {
    const unsub = useProgressStore.subscribe((state, prev) => {
      const before = Object.values(prev.progressData).filter(
        (p) => p.courseId === courseId && p.isCompleted
      ).length;
      const after = Object.values(state.progressData).filter(
        (p) => p.courseId === courseId && p.isCompleted
      ).length;

      // lesson just flipped to completed
      if (after > before) {
        // Fire caller callback (→ refetch)
        onComplete();
        // also mark the list query stale, in case someone else needs it
        // queryClient.invalidateQueries({
        //   queryKey: COURSE_WATCHING_KEYS.progress(courseId),
        // });
      }
    });
    return unsub;
  }, [courseId, onComplete]);
}
