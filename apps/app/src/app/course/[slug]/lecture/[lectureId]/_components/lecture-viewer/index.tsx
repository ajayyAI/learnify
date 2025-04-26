'use client';

import { useCourseWatching } from '@/hooks/course-watching';
import { useCallback } from 'react';
import { CourseDescription } from '../course-description';
import { LectureMediaPlayer } from '../lecture-media-player';
import LoadingSkelton from '../loading-skelton';
import { LectureSidebar } from '../sidebar';

interface LectureViewerProps {
  slug: string;
  initialLectureId: string;
}

/**
 * Main lecture viewing component
 * Handles course data loading, navigation, and rendering of lecture content
 * Uses optimized API endpoints for better performance
 */
export default function LectureViewer({
  slug,
  initialLectureId,
}: LectureViewerProps) {
  const {
    // Course data
    metadata,
    error,
    isLoading,
    accessStatus,

    // Current lesson data
    lessonDetails,
    isLessonLoading,
    lessonError,

    // Navigation utilities
    previousLectureId,
    nextLectureId,
    hasPrevious,
    hasNext,
    handleLectureChange,
    isNavigating,
    nextLessonSummary,
    prevLessonSummary,

    // Lecture ID management
    lectureIdToUse,

    // Progress utilities
    updateLessonProgress,
  } = useCourseWatching(slug, initialLectureId);

  // Handle previous lecture navigation
  const onPrevious = useCallback(() => {
    if (previousLectureId) {
      handleLectureChange(previousLectureId);
    }
  }, [previousLectureId, handleLectureChange]);

  // Handle next lecture navigation
  const onNext = useCallback(() => {
    if (nextLectureId) {
      handleLectureChange(nextLectureId);
    }
  }, [nextLectureId, handleLectureChange]);

  // Show loading state while course data is being fetched
  if (isLoading) {
    return <LoadingSkelton />;
  }

  // Show error state if course data fetching fails
  if (error || !metadata) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <div className="text-center">
          <h2 className="mb-4 font-bold text-2xl">Failed to load course</h2>
          <p className="text-muted-foreground">
            {error?.message || 'An error occurred while loading the course.'}
          </p>
        </div>
      </div>
    );
  }

  // Render the lecture viewing interface
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <div className="flex w-full flex-col lg:w-[77%]">
        <LectureMediaPlayer
          isNavigating={isNavigating}
          lectureId={lectureIdToUse || ''}
          courseSlug={slug}
          isEnrolled={accessStatus === 'ENROLLED'}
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
          accessStatus={accessStatus}
        />
        <CourseDescription slug={slug} />
      </div>

      <div className="sticky top-0 h-screen w-full overflow-y-auto lg:w-[23%]">
        <LectureSidebar
          slug={slug}
          activeLectureId={lectureIdToUse ?? ''}
          onLectureChange={handleLectureChange}
        />
      </div>
    </div>
  );
}
