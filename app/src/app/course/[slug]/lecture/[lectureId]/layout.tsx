'use client';

import { Footer } from '@/components/global/footer';
import { ProgressProvider } from '@/hooks/course-watching/progress-tracking';
import { cn } from '@/lib/utils';
import { CourseCompletionProvider } from '@/providers/course-completion-provider';
import {
  CourseWatchingProvider,
  useCourseWatchingCtx,
} from '@/providers/course-watching-provider';
import { useLectureUIStore } from '@/store/lecture';
import { ContentType, CourseAccessStatus } from '@/types';
import { useParams } from 'next/navigation';
import { type ReactNode, useCallback, useEffect, useMemo } from 'react';
import { LectureSidebar } from './_components/sidebar';

interface LectureLayoutProps {
  children: ReactNode;
}

/**
 * Inner content of the nested layout that uses the CourseWatchingContext
 */
function LectureLayoutContent({ children }: { children: ReactNode }) {
  const params = useParams();
  const lectureId = params.lectureId as string;

  // Use Zustand store for UI state
  const {
    isFullscreen,
    setFullscreen,
    isSidebarOpen,
    setSidebarOpen,
    toggleSidebar,
    isHydrated,
    setHydrated,
  } = useLectureUIStore();

  // Use optimized course watching hook with hydrated data
  const {
    // Course data
    courseDetails,
    accessStatus,
    transformedStructure,

    // Navigation utilities
    handleLectureChange,
    previousLectureId,
    nextLectureId,
    nextLessonSummary,
    prevLessonSummary,
  } = useCourseWatchingCtx();

  // Keyboard shortcuts for navigation (optimized)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(
          document.activeElement?.tagName || ''
        )
      ) {
        return;
      }

      if (e.key === 'ArrowLeft' && previousLectureId) {
        e.preventDefault();
        handleLectureChange(previousLectureId);
      } else if (e.key === 'ArrowRight' && nextLectureId) {
        e.preventDefault();
        handleLectureChange(nextLectureId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleLectureChange, previousLectureId, nextLectureId]);

  // Ensure fullscreen is properly exited on component unmount
  useEffect(() => {
    return () => {
      if (isFullscreen) {
        setFullscreen(false);
      }
    };
  }, [isFullscreen, setFullscreen]);

  // Handle hydration and initial responsive state
  useEffect(() => {
    if (!isHydrated) {
      setHydrated();

      // Set initial sidebar state based on screen size after hydration
      const isDesktop = window.innerWidth >= 1024;
      if (isDesktop) {
        // On desktop, open sidebar by default (unless persisted state says otherwise)
        const persistedState = localStorage.getItem('lecture-ui-state');
        if (persistedState) {
          const parsed = JSON.parse(persistedState);
          setSidebarOpen(parsed.state?.isSidebarOpen ?? true);
        } else {
          setSidebarOpen(true);
        }
      } else {
        // On mobile, always start closed
        setSidebarOpen(false);
      }
    }
  }, [isHydrated, setHydrated, setSidebarOpen]);

  // Handle responsive sidebar behavior
  useEffect(() => {
    if (!isHydrated) return; // Don't run until hydrated

    const handleResize = () => {
      const isDesktop = window.innerWidth >= 1024;

      // On mobile, always close sidebar when resizing
      if (!isDesktop && isSidebarOpen) {
        setSidebarOpen(false);
      }
      // On desktop, restore sidebar if it was closed due to mobile view
      else if (isDesktop && !isSidebarOpen && !isFullscreen) {
        setSidebarOpen(true);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isHydrated, isSidebarOpen, setSidebarOpen, isFullscreen]);

  const navigationProps = useMemo(
    () => ({
      onPrevious: previousLectureId
        ? () => handleLectureChange(previousLectureId)
        : () => {
            /* No-op: No previous lecture available */
          },
      onNext: nextLectureId
        ? () => handleLectureChange(nextLectureId)
        : () => {
            /* No-op: No next lecture available */
          },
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

  // If course data is not available yet, render nothing
  // The parent layout will show loading state
  if (!courseDetails) {
    return null;
  }

  return (
    <CourseCompletionProvider
      courseId={courseDetails.id}
      courseTitle={courseDetails.title}
      isEnrolled={accessStatus === CourseAccessStatus.ENROLLED}
      enrollment={courseDetails?.enrollment}
      transformedStructure={transformedStructure}
    >
      <ProgressProvider
        courseId={courseDetails.id}
        lessonId={lectureId}
        contentType={ContentType.DOCUMENT} // Will be overridden by actual content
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
            {children}
            <Footer />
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
              className="flex h-12 w-12 items-center justify-center rounded-full bg-primary shadow-lg transition-colors hover:bg-primary/90"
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
              >
                <title>Menu icon</title>
                <line x1="3" x2="21" y1="6" y2="6" />
                <line x1="3" x2="21" y1="12" y2="12" />
                <line x1="3" x2="21" y1="18" y2="18" />
              </svg>
            </button>
          </div>

          {/* Desktop sidebar toggle button - Only visible on desktop when sidebar is closed */}
          <div
            className={cn(
              '-translate-y-1/2 fixed top-1/2 right-4 z-40 hidden lg:block',
              (isSidebarOpen || isFullscreen) && 'hidden'
            )}
          >
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-primary shadow-lg transition-all duration-200 hover:scale-105 hover:bg-primary/90"
              aria-label="Open course sidebar"
              title="Open course sidebar"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-black"
              >
                <title>Chevron left icon</title>
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          </div>

          {/* Sidebar Component */}
          <div
            className={cn(
              // Mobile styles
              'fixed inset-y-0 right-0 z-40 h-full w-[320px] transform overflow-hidden border-white/10 border-t border-l bg-background transition-transform duration-300 ease-in-out',
              isSidebarOpen ? 'translate-x-0' : 'translate-x-full',
              // Desktop styles
              'lg:relative lg:inset-auto lg:block lg:h-screen lg:flex-shrink-0 lg:transition-all lg:duration-300',
              // Desktop collapsed state or fullscreen
              !isSidebarOpen || isFullscreen
                ? 'lg:w-0 lg:translate-x-full'
                : 'lg:w-[380px] lg:translate-x-0 xl:w-[420px]'
            )}
          >
            <LectureSidebar
              activeLectureId={lectureId}
              onLectureChange={handleLectureChange}
              onClose={() => setSidebarOpen(false)}
              onToggle={toggleSidebar}
              isOpen={isSidebarOpen}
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
  );
}

/**
 * Nested layout for lecture content
 * Handles lecture-specific UI elements and provides context for lecture content
 * This prevents the entire page from rerendering when changing lectures
 */
export default function LectureLayout({ children }: LectureLayoutProps) {
  const params = useParams();
  const slug = params.slug as string;
  const lectureId = params.lectureId as string;

  return (
    <CourseWatchingProvider slug={slug} currentLectureId={lectureId}>
      <LectureLayoutContent>{children}</LectureLayoutContent>
    </CourseWatchingProvider>
  );
}
