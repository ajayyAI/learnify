'use client';

import { useCourseWatching } from '@/hooks/course-watching';
import { ProgressProvider } from '@/hooks/course-watching/progress-tracking';
import { useLectureUIStore } from '@/store/lecture';
import { cn } from '@learnify/design-system/lib/utils';
import { ContentType } from '@learnify/types';
import type { LessonDetails } from '@learnify/types';
import { CourseAccessStatus } from '@learnify/types/dist/course/watching';
import dynamic from 'next/dynamic';
import { useParams, useRouter } from 'next/navigation';
import { memo, useCallback, useEffect, useMemo } from 'react';
import { CourseDescription } from './_components/course-description';
import { LectureMediaPlayer } from './_components/lecture-media-player';
import { ErrorState } from './_components/lecture-media-player/components';
import LoadingSkelton from './_components/loading-skelton';
import { ScrollbarStyles } from './_components/scrollbar-styles';
import { LectureSidebar } from './_components/sidebar';

const CourseCompletionCelebration = dynamic(
  () =>
    import('@/components/global/course-completion-celebration').then(
      (mod) => mod.CourseCompletionCelebration
    ),
  {
    ssr: false,
    loading: () => null,
  }
);

/**
 * Lecture page component that combines content and sidebar
 * This component integrates the lecture content and sidebar in a single view,
 * replacing the previous parallel routes implementation for better maintainability.
 * @returns The lecture page with integrated sidebar and content areas
 */
function LecturePage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;
  const lectureId = params.lectureId as string;

  // Use Zustand store for UI state
  const { isFullscreen, setFullscreen, isSidebarOpen, setSidebarOpen } =
    useLectureUIStore();

  // Use optimized course watching hook with hydrated data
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
    isNavigating,
    nextLessonSummary,
    prevLessonSummary,

    // Course completion celebration
    showCompletionCelebration,
    handleCloseCelebration,

    // Course structure
    structure,
  } = useCourseWatching(slug, lectureId);

  // Handle previous lecture navigation
  const onPrevious = useCallback(() => {
    if (previousLectureId) {
      router.push(`/course/${slug}/lecture/${previousLectureId}`);
    }
  }, [previousLectureId, router, slug]);

  // Handle next lecture navigation
  const onNext = useCallback(() => {
    if (nextLectureId) {
      router.push(`/course/${slug}/lecture/${nextLectureId}`);
    }
  }, [nextLectureId, router, slug]);

  // Handle fullscreen state changes
  const handleFullscreenChange = useCallback(
    (fullscreenState: boolean) => {
      setFullscreen(fullscreenState);

      // When entering fullscreen, close sidebar if open
      if (fullscreenState && isSidebarOpen) {
        setSidebarOpen(false);
      }
    },
    [isSidebarOpen, setFullscreen, setSidebarOpen]
  );

  // Ensure fullscreen is properly exited on component unmount
  useEffect(() => {
    return () => {
      if (isFullscreen) {
        setFullscreen(false);
      }
    };
  }, [isFullscreen, setFullscreen]);

  // Handle view certificate navigation
  const handleViewCertificate = useCallback(() => {
    router.push('/certificates');
    handleCloseCelebration();
  }, [router, handleCloseCelebration]);

  // Memoize navigation object
  const navigationProps = useMemo(
    () => ({
      onPrevious,
      onNext,
      disablePrevious: !hasPrevious,
      disableNext: !hasNext,
      nextLessonData: nextLessonSummary || undefined,
      prevLessonData: prevLessonSummary || undefined,
    }),
    [
      onPrevious,
      onNext,
      hasPrevious,
      hasNext,
      nextLessonSummary,
      prevLessonSummary,
    ]
  );

  // Memoize fullscreen object
  const fullscreenProps = useMemo(
    () => ({
      isFullscreen,
      onFullscreenChange: handleFullscreenChange,
    }),
    [isFullscreen, handleFullscreenChange]
  );

  // Handle lecture selection
  const handleLectureChange = useCallback(
    (newLectureId: string) => {
      // Prevent navigation to the same lecture
      if (newLectureId === lectureId) return;

      // Close sidebar on mobile immediately for better perceived performance
      if (window.innerWidth < 1024) {
        setSidebarOpen(false);
      }

      // Use client-side navigation to change the lecture without full page reload
      router.push(`/course/${slug}/lecture/${newLectureId}`, {
        scroll: false, // Prevent scrolling to top on navigation
      });
    },
    [router, slug, setSidebarOpen, lectureId]
  );

  // Show loading state while course data is being fetched
  if (isLoading) {
    return <LoadingSkelton />;
  }

  // Show error state if course data fetching fails
  if (error || !metadata) {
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
      {/* Course Completion Celebration */}
      <CourseCompletionCelebration
        show={showCompletionCelebration}
        courseTitle={metadata.title}
        onClose={handleCloseCelebration}
        onViewCertificate={handleViewCertificate}
      />

      {/* Use the combined LectureProgressProvider for both content and sidebar */}
      <ProgressProvider
        courseId={metadata.id}
        lessonId={lectureId}
        contentType={lessonDetails?.contentType || ContentType.DOCUMENT}
        isEnrolled={accessStatus === CourseAccessStatus.ENROLLED}
        navigation={navigationProps}
        fullscreen={fullscreenProps}
        courseStructure={structure}
      >
        {/* Main Content Area with Sidebar */}
        <div className="relative flex flex-1 overflow-hidden">
          {/* Main Content */}
          <div
            className={cn(
              'relative flex-1 overflow-auto content-scrollbar',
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
              isEnrolled={accessStatus === CourseAccessStatus.ENROLLED}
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
      <ScrollbarStyles variant="light" width={6} />
    </div>
  );
}

export default memo(LecturePage);
