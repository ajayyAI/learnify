'use client';

import { useLectureNavigation } from '@/hooks/lecture';
import { useLectureStore } from '@/store/lecture';
import { useEffect } from 'react';
import { CourseDescription } from '../course-description';
import { LectureMediaPlayer } from '../lecture-media-player';
import { LectureSidebar } from '../sidebar';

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
    <div className="flex min-h-screen flex-col lg:flex-row">
      <div className="flex w-full flex-col lg:w-[80%]">
        <LectureMediaPlayer
          isNavigating={isNavigating}
          lectureId={activeLectureId}
          onPrevious={onPrevious}
          onNext={onNext}
          disablePrevious={!hasPrevious}
          disableNext={!hasNext}
        />
        <CourseDescription slug={slug} />
      </div>

      <div className="sticky top-0 h-screen w-full overflow-y-auto lg:w-[20%]">
        <LectureSidebar
          slug={slug}
          activeLectureId={activeLectureId}
          onLectureChange={handleLectureChange}
        />
      </div>
    </div>
  );
}
