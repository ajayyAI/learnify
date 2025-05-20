'use client';

import { CourseDescription } from '@/app/course/[slug]/lecture/[lectureId]/_components/course-description';
import { LectureMediaPlayer } from '@/app/course/[slug]/lecture/[lectureId]/_components/lecture-media-player';
import { cn } from '@learnify/design-system/lib/utils';
import {
  CourseAccessStatus,
  type LessonDetails,
  type LessonSummary,
  type UpdateLessonProgressRequest,
} from '@learnify/types';
import { memo } from 'react';

interface MainContentProps {
  isFullscreen: boolean;
  isNavigating: boolean;
  lectureId: string;
  courseSlug: string;
  accessStatus: CourseAccessStatus;
  onPrevious: () => void;
  onNext: () => void;
  hasPrevious: boolean;
  hasNext: boolean;
  lessonDetails: LessonDetails | null;
  isLessonLoading: boolean;
  lessonError: Error | null;
  nextLessonSummary: LessonSummary | null;
  prevLessonSummary: LessonSummary | null;
  updateLessonProgress: (
    lectureId: string,
    data: UpdateLessonProgressRequest
  ) => void;
  handleFullscreenChange: (fullscreenState: boolean) => void;
}

/**
 * Main content component for lecture viewer
 * Handles the rendering of lecture media player and course description
 */
export const MainContent = memo(function MainContent({
  isFullscreen,
  isNavigating,
  lectureId,
  courseSlug,
  accessStatus,
  onPrevious,
  onNext,
  hasPrevious,
  hasNext,
  lessonDetails,
  isLessonLoading,
  lessonError,
  nextLessonSummary,
  prevLessonSummary,
  updateLessonProgress,
  handleFullscreenChange,
}: MainContentProps) {
  return (
    <div
      className={cn(
        'flex flex-1 flex-col',
        isFullscreen && 'fixed inset-0 z-50 bg-black'
      )}
    >
      {/* Media Player Container */}
      <div
        className={cn(
          'bg-background py-4',
          isFullscreen && 'flex h-full items-center justify-center p-0'
        )}
      >
        <div
          className={cn(
            'mx-auto px-4',
            isFullscreen ? 'h-full w-full' : 'max-w-6xl'
          )}
        >
          <div
            className={cn(
              'overflow-hidden',
              !isFullscreen && 'rounded-xl shadow-lg'
            )}
          >
            <LectureMediaPlayer
              isNavigating={isNavigating}
              lectureId={lectureId}
              courseSlug={courseSlug}
              isEnrolled={accessStatus === CourseAccessStatus.ENROLLED}
              onPrevious={onPrevious}
              onNext={onNext}
              disablePrevious={!hasPrevious}
              disableNext={!hasNext}
              lessonData={lessonDetails}
              isLoading={isLessonLoading}
              error={lessonError}
              nextLessonData={nextLessonSummary}
              prevLessonData={prevLessonSummary}
              onProgressUpdate={updateLessonProgress}
              isFullscreen={isFullscreen}
              onFullscreenChange={handleFullscreenChange}
            />
          </div>
        </div>
      </div>

      {/* Course Description - Hide when in fullscreen mode */}
      {!isFullscreen && (
        <div className="mx-auto w-full max-w-6xl px-4 py-6">
          <CourseDescription slug={courseSlug} />
        </div>
      )}
    </div>
  );
});
