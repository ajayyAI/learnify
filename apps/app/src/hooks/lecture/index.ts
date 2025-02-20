import { onGetLectureDetails } from '@/actions/course';
import { useLectureStore } from '@/store/lecture';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo } from 'react';

export const useLectureNavigation = (slug: string) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    activeLectureId,
    setActiveLecture,
    isNavigating,
    setNavigating,
    courseSections,
  } = useLectureStore();

  const flattenedLectures = useMemo(
    () => courseSections.flatMap((section) => section.contents),
    [courseSections]
  );

  const currentIndex = useMemo(
    () => flattenedLectures.findIndex((l) => l.id === activeLectureId),
    [flattenedLectures, activeLectureId]
  );

  const hasPrevious = currentIndex > 0;
  const hasNext =
    currentIndex > -1 && currentIndex < flattenedLectures.length - 1;
  const previousLectureId = hasPrevious
    ? flattenedLectures[currentIndex - 1].id
    : null;
  const nextLectureId = hasNext ? flattenedLectures[currentIndex + 1].id : null;

  const handleLectureChange = useCallback(
    async (newLectureId: string) => {
      if (newLectureId === activeLectureId || isNavigating) return;

      try {
        setNavigating(true);
        setActiveLecture(newLectureId);

        await queryClient.prefetchQuery({
          queryKey: ['lecture', newLectureId],
          queryFn: () => onGetLectureDetails(newLectureId),
        });

        router.push(`/courses/${slug}/lecture/${newLectureId}`);
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error(error);
      } finally {
        setNavigating(false);
      }
    },
    [
      activeLectureId,
      isNavigating,
      setNavigating,
      setActiveLecture,
      router,
      slug,
      queryClient,
    ]
  );

  return {
    previousLectureId,
    nextLectureId,
    hasPrevious,
    hasNext,
    handleLectureChange,
    isNavigating,
  };
};
