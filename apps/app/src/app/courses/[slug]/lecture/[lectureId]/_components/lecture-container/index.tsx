'use client';

import { useLectureNavigation } from '@/hooks/lecture';
import { useLectureStore } from '@/store/lecture';
import { useEffect } from 'react';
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
  const { activeLectureId, setActiveLecture } = useLectureStore();

  useEffect(() => {
    setActiveLecture(initialLectureId);
  }, [initialLectureId, setActiveLecture]);

  const {
    previousLectureId,
    nextLectureId,
    hasPrevious,
    hasNext,
    handleLectureChange,
    isNavigating,
  } = useLectureNavigation(slug);

  const onPrevious = () => {
    if (previousLectureId) {
      handleLectureChange(previousLectureId);
    }
  };

  const onNext = () => {
    if (nextLectureId) {
      handleLectureChange(nextLectureId);
    }
  };

  return (
    <div className="flex h-screen flex-col lg:flex-row">
      <div className="w-full lg:w-[80%]">
        <VideoPlayer
          isNavigating={isNavigating}
          lectureId={activeLectureId}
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
