'use client';

import { FeedbackCard } from '@/components/global/feedback/feedback-card';
import { cn } from '@/lib/utils';
import { useCourseWatchingCtx } from '@/providers/course-watching-provider';
import { useLectureUIStore } from '@/store/lecture';
import type { LessonDetails } from '@/types';
import { useParams } from 'next/navigation';
import { memo } from 'react';
import LoadingSkelton from '../loading';
import { CourseDescription } from './_components/course-description';
import { LectureMediaPlayer } from './_components/lecture-media-player';
import { ErrorState } from './_components/lecture-media-player/components';

/**
 * Lightweight lecture page component
 * This component only handles the content display, while the layout component
 * handles the UI structure, sidebar, and providers
 * @returns The lecture content area
 */
function LecturePage() {
  const params = useParams();
  const slug = params.slug as string;

  // Use Zustand store for UI state
  const { isFullscreen } = useLectureUIStore();

  // Use optimized course watching hook with hydrated data
  const {
    // Course data
    error,
    isLoading,

    // Current lesson data
    lessonDetails,
    isLessonLoading,
    lessonError,
    isNavigating,
  } = useCourseWatchingCtx();

  // Show loading state while course data is being fetched
  if (isLoading) {
    return <LoadingSkelton />;
  }

  // Show error state if course data fetching fails
  if (error) {
    return (
      <ErrorState
        error={
          error || 'An error occurred while loading the course information.'
        }
        onRetry={() => {
          window.location.reload();
        }}
      />
    );
  }

  // Render only the content area - layout handles the structure
  return (
    <>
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
              lessonData={lessonDetails as LessonDetails}
              isLoading={isLessonLoading}
              error={lessonError}
              courseSlug={slug}
            />
          </div>
        </div>
      </div>

      {/* Course Description and Feedback - Hide when in fullscreen mode */}
      {!isFullscreen && (
        <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6">
          <div className="space-y-6">
            <CourseDescription slug={slug} />
          </div>

          {/* Feedback Card */}
          <div className="mt-8">
            <FeedbackCard />
          </div>
        </div>
      )}
    </>
  );
}

export default memo(LecturePage);
