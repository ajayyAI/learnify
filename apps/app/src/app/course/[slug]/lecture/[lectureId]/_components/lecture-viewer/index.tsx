'use client';

import { CourseCompletionCelebration } from '@/components/global/course-completion-celebration';
import { useCourseWatching } from '@/hooks/course-watching';
import { useLectureStore } from '@/store/lecture';
import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import { ChevronLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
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

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
export default function LectureViewer({
  slug,
  initialLectureId,
}: LectureViewerProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const router = useRouter();

  // Use Zustand store for fullscreen state
  const { isFullscreen, setFullscreen } = useLectureStore();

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

    // Course completion celebration
    showCompletionCelebration,
    handleCloseCompletionCelebration,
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

  // Toggle sidebar visibility on mobile
  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen((prev) => !prev);
  }, []);

  // Close sidebar when pressing Escape key
  useEffect(() => {
    const handleEscKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isSidebarOpen) {
        setIsSidebarOpen(false);
      }
    };

    window.addEventListener('keydown', handleEscKey);
    return () => window.removeEventListener('keydown', handleEscKey);
  }, [isSidebarOpen]);

  // Handle fullscreen state changes
  const handleFullscreenChange = useCallback(
    (fullscreenState: boolean) => {
      setFullscreen(fullscreenState);

      // When entering fullscreen, close sidebar if open
      if (fullscreenState && isSidebarOpen) {
        setIsSidebarOpen(false);
      }

      // Toggle fullscreen-active class on html element
      const htmlElement = document.documentElement;
      if (fullscreenState) {
        htmlElement.classList.add('fullscreen-active');
      } else {
        htmlElement.classList.remove('fullscreen-active');
      }

      // Force document body to be non-scrollable in fullscreen mode
      document.body.style.overflow = fullscreenState ? 'hidden' : '';
    },
    [isSidebarOpen, setFullscreen]
  );

  // Handle keyboard shortcuts for fullscreen
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Only handle 'F' key press if not in an input field or textarea
      const isInputActive =
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement;

      // F key for fullscreen toggle
      if ((event.key === 'f' || event.key === 'F') && !isInputActive) {
        event.preventDefault();
        setFullscreen(!isFullscreen);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, setFullscreen]);

  // Ensure fullscreen is properly exited on component unmount
  useEffect(() => {
    return () => {
      if (isFullscreen) {
        setFullscreen(false);
        document.documentElement.classList.remove('fullscreen-active');
        document.body.style.overflow = '';
      }
    };
  }, [isFullscreen, setFullscreen]);

  const handleViewCertificate = useCallback(() => {
    if (!metadata) return;
    router.push('/certificates');
    handleCloseCompletionCelebration();
  }, [metadata, router, handleCloseCompletionCelebration]);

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
    <div className="flex h-screen flex-col bg-background lg:flex-row">
      {/* Course Completion Celebration */}
      {showCompletionCelebration && metadata && (
        <CourseCompletionCelebration
          courseTitle={metadata.title}
          onClose={handleCloseCompletionCelebration}
          onViewCertificate={handleViewCertificate}
        />
      )}
      {/* Mobile Header with Sidebar Toggle - Hide when in fullscreen mode */}
      {!isFullscreen && !isSidebarOpen && (
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="-translate-y-1/2 fixed top-1/2 right-0 z-50 h-10 w-8 rounded-l-full bg-primary hover:bg-primary/90 lg:hidden"
          aria-label={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
        >
          <ChevronLeft
            className={cn(
              'h-6 w-6 text-primary-foreground transition-transform',
              isSidebarOpen && 'rotate-180'
            )}
          />
        </Button>
      )}

      {/* Main Content */}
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
                isFullscreen={isFullscreen}
                onFullscreenChange={handleFullscreenChange}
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

      {/* Sidebar - Desktop (fixed width) & Mobile (slide-in) - Hide when in fullscreen mode */}
      {!isFullscreen && (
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
            activeLectureId={lectureIdToUse ?? ''}
            onLectureChange={(lectureId) => {
              handleLectureChange(lectureId);
              // Close sidebar on mobile after navigation
              if (window.innerWidth < 1024) {
                setIsSidebarOpen(false);
              }
            }}
            onClose={isSidebarOpen ? toggleSidebar : undefined}
          />
        </div>
      )}

      {/* Backdrop for mobile sidebar - Hide when in fullscreen mode */}
      {isSidebarOpen && !isFullscreen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={toggleSidebar}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              toggleSidebar();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Close sidebar"
        />
      )}
    </div>
  );
}
