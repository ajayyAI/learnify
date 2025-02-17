'use client';

import { onGetLectureDetails } from '@/actions/course';
import { QueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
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
  const [currentLectureId, setCurrentLectureId] = useState(initialLectureId);
  const [isNavigating, setIsNavigating] = useState(false);
  const router = useRouter();
  const queryClient = new QueryClient();

  useEffect(() => {
    setCurrentLectureId(initialLectureId);
  }, [initialLectureId]);

  const handleLectureChange = useCallback(
    async (newLectureId: string) => {
      if (newLectureId === currentLectureId || isNavigating) return;

      setIsNavigating(true);
      setCurrentLectureId(newLectureId);

      try {
        queryClient.prefetchQuery({
          queryKey: ['lecture', newLectureId],
          queryFn: () => onGetLectureDetails(newLectureId),
        });

        router.push(`/courses/${slug}/lecture/${newLectureId}`);
      } finally {
        setIsNavigating(false);
      }
    },
    [currentLectureId, isNavigating, queryClient, router, slug]
  );

  return (
    <div className="flex h-screen flex-col lg:flex-row">
      <div className="w-full lg:w-[80%]">
        <VideoPlayer
          key={currentLectureId}
          lectureId={currentLectureId}
          isNavigating={isNavigating}
        />
      </div>
      <div className="h-full w-full overflow-y-auto border-l lg:w-[20%]">
        <LectureSidebar
          slug={slug}
          activeLectureId={currentLectureId}
          onLectureChange={handleLectureChange}
        />
      </div>
    </div>
  );
}
