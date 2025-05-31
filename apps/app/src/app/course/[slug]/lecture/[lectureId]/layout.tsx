'use client';

import { Footer } from '@/components/global/footer';
import { ProgressProvider } from '@/hooks/course-watching/progress-tracking';
import { CourseCompletionProvider } from '@/providers/course-completion-provider';
import {
  CourseWatchingProvider,
  useCourseWatchingCtx,
} from '@/providers/course-watching-provider';
import { useLectureUIStore } from '@/store/lecture';
import { cn } from '@learnify/design-system/lib/utils';
import { ContentType } from '@learnify/types';
import { CourseAccessStatus } from '@learnify/types/dist/course/watching';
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
  const { isFullscreen, setFullscreen, isSidebarOpen, setSidebarOpen } =
    useLectureUIStore();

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
    <CourseWatchingProvider slug={slug} initialLectureId={lectureId}>
      <LectureLayoutContent>{children}</LectureLayoutContent>
    </CourseWatchingProvider>
  );
}
