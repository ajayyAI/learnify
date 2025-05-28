'use client';

import { useCourseWatching } from '@/hooks/course-watching';
import { ProgressProvider } from '@/hooks/course-watching/progress-tracking';
import { CourseCompletionProvider } from '@/providers/course-completion-provider';
import { useLectureUIStore } from '@/store/lecture';
import { cn } from '@learnify/design-system/lib/utils';
import { ContentType } from '@learnify/types';
import type { LessonDetails } from '@learnify/types';
import { CourseAccessStatus } from '@learnify/types/dist/course/watching';
import { useParams } from 'next/navigation';
import { memo, useCallback, useEffect, useMemo } from 'react';
import { CourseDescription } from './_components/course-description';
import { LectureMediaPlayer } from './_components/lecture-media-player';
import { ErrorState } from './_components/lecture-media-player/components';
import LoadingSkelton from './_components/loading-skelton';
import { ScrollbarStyles } from './_components/scrollbar-styles';
import { LectureSidebar } from './_components/sidebar';

/**
 * Lecture page component that combines content and sidebar
 * This component integrates the lecture content and sidebar in a single view,
 * replacing the previous parallel routes implementation for better maintainability.
 * @returns The lecture page with integrated sidebar and content areas
 */
function LecturePage() {
  const params = useParams();
  const slug = params.slug as string;
  const lectureId = params.lectureId as string;

  // Use Zustand store for UI state
  const { isFullscreen, setFullscreen, isSidebarOpen, setSidebarOpen } =
    useLectureUIStore();

  // Use optimized course watching hook with hydrated data
  const {
    // Course data
    courseDetails,
    error,
    isLoading,
    accessStatus,

    // Current lesson data
    lessonDetails,
    isLessonLoading,
    lessonError,

    // Navigation utilities
    handleLectureChange,
    isNavigating,
    previousLectureId,
    nextLectureId,
    nextLessonSummary,
    prevLessonSummary,
  } = useCourseWatching(slug, lectureId);

  // Ensure fullscreen is properly exited on component unmount
  useEffect(() => {
    return () => {
      if (isFullscreen) {
        setFullscreen(false);
      }
    };
  }, [isFullscreen, setFullscreen]);

  const navigationProps = useMemo(
    () => ({
      onPrevious: previousLectureId
        ? () => handleLectureChange(previousLectureId)
        : // biome-ignore lint/suspicious/noEmptyBlockStatements: no explanation
          () => {},
      onNext: nextLectureId
        ? () => handleLectureChange(nextLectureId)
        : // biome-ignore lint/suspicious/noEmptyBlockStatements: no explanation
          () => {},
      disablePrevious: !previousLectureId,
      disableNext: !nextLectureId,
      nextLessonData: nextLessonSummary || undefined,
      prevLessonData: prevLessonSummary || undefined,
    }),
    [
      previousLectureId,
      nextLectureId,
      handleLectureChange,
      nextLessonSummary,
      prevLessonSummary,
    ]
  );

  const handleFullscreenChange = useCallback(
    (isFullscreen: boolean) => {
      setFullscreen(isFullscreen);
      if (isFullscreen && isSidebarOpen) {
        setSidebarOpen(false);
      }
    },
    [setFullscreen, isSidebarOpen, setSidebarOpen]
  );

  // Memoize fullscreen object
  const fullscreenProps = useMemo(
    () => ({
      isFullscreen,
      onFullscreenChange: handleFullscreenChange,
    }),
    [isFullscreen, handleFullscreenChange]
  );

  // Show loading state while course data is being fetched
  if (isLoading) {
    return <LoadingSkelton />;
  }

  // Show error state if course data fetching fails
  if (error || !courseDetails) {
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

  // Render the lecture viewing interface with integrated sidebar
  return (
    <div className="flex flex-1 flex-col">
      <CourseCompletionProvider
        courseId={courseDetails.id}
        courseTitle={courseDetails.title}
        isEnrolled={accessStatus === CourseAccessStatus.ENROLLED}
      >
        <ProgressProvider
          courseId={courseDetails.id}
          lessonId={lectureId}
          contentType={lessonDetails?.contentType || ContentType.DOCUMENT}
          isEnrolled={accessStatus === CourseAccessStatus.ENROLLED}
          navigation={navigationProps}
          fullscreen={fullscreenProps}
        >
          <div className="relative flex flex-1 overflow-hidden">
            <div
              className={cn(
                'relative flex-1 overflow-auto content-scrollbar',
                isFullscreen && 'fixed inset-0 z-50 bg-black'
              )}
            >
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

              {/* Course Description - Hide when in fullscreen mode */}
              {!isFullscreen && (
                <div className="mx-auto w-full max-w-6xl px-4 py-6">
                  <CourseDescription slug={slug} />
                </div>
              )}
            </div>

            {/* Mobile sidebar toggle button - Only visible on mobile when sidebar is closed */}
            <div
              className={cn(
                'fixed right-4 bottom-4 z-40 lg:hidden',
                isSidebarOpen && 'hidden'
              )}
            >
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-primary shadow-lg"
                aria-label="Open course sidebar"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-black"
                  aria-labelledby="menuIconTitle"
                >
                  <title id="menuIconTitle">Menu</title>
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
            </div>

            {/* Sidebar Component */}
            <div
              className={cn(
                // Mobile styles
                'fixed inset-y-0 right-0 z-40 h-full w-[320px] transform overflow-hidden border-white/10 border-t border-l bg-background transition-transform duration-300 ease-in-out lg:translate-x-0',
                isSidebarOpen ? 'translate-x-0' : 'translate-x-full',
                // Desktop styles
                'lg:relative lg:inset-auto lg:block lg:h-screen lg:w-[380px] lg:flex-shrink-0 lg:transform-none xl:w-[420px]'
              )}
            >
              <LectureSidebar
                slug={slug}
                activeLectureId={lectureId}
                onLectureChange={handleLectureChange}
                onClose={() => setSidebarOpen(false)}
              />
            </div>

            {/* Backdrop for mobile sidebar */}
            {isSidebarOpen && (
              <div
                className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
                onClick={() => setSidebarOpen(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSidebarOpen(false);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Close sidebar"
              />
            )}
          </div>
        </ProgressProvider>
      </CourseCompletionProvider>
      <ScrollbarStyles variant="light" width={6} />
    </div>
  );
}

export default memo(LecturePage);
