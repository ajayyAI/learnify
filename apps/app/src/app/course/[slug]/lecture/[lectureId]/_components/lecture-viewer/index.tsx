'use client';

import { useCourseWatchingExperience } from '@/hooks/course-watching';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import type { LessonWithAccessControl } from '@learnify/types';
import { useCallback } from 'react';
import { CourseDescription } from '../course-description';
import { LectureMediaPlayer } from '../lecture-media-player';
import { LectureSidebar } from '../sidebar';

interface LectureViewerProps {
  slug: string;
  initialLectureId: string;
}

/**
 * Main lecture viewing component
 * Handles course data loading, navigation, and rendering of lecture content
 * Uses server-computed data for access control and progress tracking
 */
export default function LectureViewer({
  slug,
  initialLectureId,
}: LectureViewerProps) {
  // Use the combined course watching hook for all lecture-related data and functionality
  const {
    // Course data
    course,
    courseError,
    isCourseLoading,

    // Current lesson data
    lessonData,
    isLessonLoading,
    lessonError,

    // Navigation utilities
    previousLectureId,
    nextLectureId,
    hasPrevious,
    hasNext,
    handleLectureChange,
    isNavigating,
    nextLessonData,
    prevLessonData,

    // Lecture ID management
    lectureIdToUse,

    // Progress utilities
    updateLessonProgress,
  } = useCourseWatchingExperience(slug, initialLectureId);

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
  if (isCourseLoading) {
    return (
      <div className="flex min-h-screen flex-col lg:flex-row">
        <div className="flex w-full flex-col lg:w-[77%]">
          {/* Media Player Skeleton */}
          <div className="relative aspect-video w-full bg-black/80">
            <Skeleton className="absolute inset-0" />

            {/* Video Controls Skeleton */}
            <div className="absolute right-0 bottom-4 left-0 flex items-center justify-between px-4">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className="h-2 w-48 rounded-full" />
                <Skeleton className="h-8 w-8 rounded-full" />
              </div>
              <Skeleton className="h-8 w-8 rounded-full" />
            </div>
          </div>

          {/* Course Description Section Skeleton */}
          <section className="mx-auto max-w-5xl px-4 py-4 lg:px-12">
            <div className="flex flex-col space-y-2">
              <Skeleton className="h-8 w-1/2 rounded-lg" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-6 w-6 rounded-full" />
                <Skeleton className="h-4 w-32 rounded-lg" />
              </div>
            </div>
          </section>
        </div>

        {/* Sidebar Skeleton */}
        <div className="sticky top-0 h-screen w-full overflow-y-auto border-gray-200 border-l bg-background lg:w-[23%]">
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-32 rounded-lg" />
              <Skeleton className="h-5 w-16 rounded-lg" />
            </div>
            <Skeleton className="h-2 w-full rounded-full" />
            <div className="flex justify-between text-xs">
              <Skeleton className="h-3 w-24 rounded-lg" />
              <Skeleton className="h-3 w-20 rounded-lg" />
              <Skeleton className="h-3 w-16 rounded-lg" />
            </div>
          </div>

          <div className="space-y-1 p-1">
            {[1, 2, 3].map((sectionIndex) => (
              <div key={sectionIndex} className="overflow-hidden rounded-md">
                <div className="bg-muted/20 px-4 py-3">
                  <div className="flex w-full flex-col items-start">
                    <Skeleton className="h-5 w-3/4 rounded-lg" />
                    <div className="mt-1 flex w-full flex-col">
                      <div className="flex items-center justify-between">
                        <Skeleton className="h-3 w-20 rounded-lg" />
                        <Skeleton className="h-3 w-16 rounded-lg" />
                      </div>
                      <Skeleton className="mt-1 h-1 w-full rounded-full" />
                    </div>
                  </div>
                </div>

                <div className="bg-background">
                  {[1, 2, 3].map((lessonIndex) => (
                    <div
                      key={`${sectionIndex}-${lessonIndex}`}
                      className="flex items-center gap-3 border-gray-100 border-b px-4 py-3"
                    >
                      <Skeleton className="h-4 w-4 rounded-full" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-full rounded-lg" />
                        <div className="mt-1 flex items-center gap-2">
                          <Skeleton className="h-3 w-6 rounded-lg" />
                          <Skeleton className="h-3 w-12 rounded-lg" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Show error state if course data fetching fails
  if (courseError || !course) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <div className="text-center">
          <h2 className="mb-4 font-bold text-2xl">Failed to load course</h2>
          <p className="text-muted-foreground">
            {courseError?.message ||
              'An error occurred while loading the course.'}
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
          onPrevious={onPrevious}
          onNext={onNext}
          disablePrevious={!hasPrevious}
          disableNext={!hasNext}
          lessonData={lessonData as LessonWithAccessControl | undefined}
          isLoading={isLessonLoading}
          error={lessonError}
          nextLessonData={nextLessonData}
          prevLessonData={prevLessonData}
          onProgressUpdate={updateLessonProgress}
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
