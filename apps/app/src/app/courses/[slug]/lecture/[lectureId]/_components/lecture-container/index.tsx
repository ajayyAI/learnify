'use client';

import { onGetLectureDetails } from '@/actions/course';
import { useLectureStore } from '@/store/lecture';
import { QueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo } from 'react';
import { LectureSidebar } from '../sidebar';
import { VideoPlayer } from '../video-player';

interface LectureContainerProps {
  initialLectureId: string;
  slug: string;
}

export default function LectureContainer({
  initialLectureId,
  slug,
}: LectureContainerProps) {
  const router = useRouter();
  const queryClient = new QueryClient();
  const {
    activeLectureId,
    setActiveLecture,
    isNavigating,
    setNavigating,
    courseSections,
  } = useLectureStore();

  useEffect(() => {
    setActiveLecture(initialLectureId);
  }, [initialLectureId, setActiveLecture]);

  const flattenedLectures = useMemo(() => {
    return courseSections.flatMap((section) => section.contents);
  }, [courseSections]);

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
      setNavigating(true);
      setActiveLecture(newLectureId);

      await queryClient.prefetchQuery({
        queryKey: ['lecture', newLectureId],
        queryFn: () => onGetLectureDetails(newLectureId),
      });

      router.push(`/courses/${slug}/lecture/${newLectureId}`);
      setNavigating(false);
    },
    [
      activeLectureId,
      isNavigating,
      queryClient,
      router,
      setActiveLecture,
      setNavigating,
      slug,
    ]
  );

  const onPrevious = useCallback(() => {
    if (previousLectureId) {
      handleLectureChange(previousLectureId);
    }
  }, [previousLectureId, handleLectureChange]);

  const onNext = useCallback(() => {
    if (nextLectureId) {
      handleLectureChange(nextLectureId);
    }
  }, [nextLectureId, handleLectureChange]);

  return (
    <div className="flex h-screen flex-col lg:flex-row">
      <div className="w-full lg:w-[80%]">
        <VideoPlayer
          lectureId={activeLectureId}
          isNavigating={isNavigating}
          onPrevious={onPrevious}
          onNext={onNext}
          disablePrevious={!hasPrevious}
          disableNext={!hasNext}
        />
      </div>
      <div className="h-full w-full overflow-y-auto border-l lg:w-[20%]">
        <LectureSidebar
          slug={slug}
          activeLectureId={activeLectureId}
          onLectureChange={handleLectureChange}
        />
      </div>
    </div>
  );
}
