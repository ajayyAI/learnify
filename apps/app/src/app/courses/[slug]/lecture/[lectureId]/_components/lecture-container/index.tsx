'use client';

import { onGetLectureDetails } from '@/actions/course';
import { useLectureStore } from '@/store/lecture';
import { QueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect } from 'react';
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
  const { activeLectureId, setActiveLecture, isNavigating, setNavigating } =
    useLectureStore();

  useEffect(() => {
    setActiveLecture(initialLectureId);
  }, [initialLectureId, setActiveLecture]);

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

  return (
    <div className="flex h-screen flex-col lg:flex-row">
      <div className="w-full lg:w-[80%]">
        <VideoPlayer lectureId={activeLectureId} isNavigating={isNavigating} />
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
