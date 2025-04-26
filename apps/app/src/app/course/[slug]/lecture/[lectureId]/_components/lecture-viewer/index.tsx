'use client';

import { useCourseWatching } from '@/hooks/course-watching';
import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import { Menu, X } from 'lucide-react';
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
export default function LectureViewer({
  slug,
  initialLectureId,
}: LectureViewerProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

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
      {/* Mobile Header with Sidebar Toggle */}
      <div className="sticky top-0 z-50 flex h-14 items-center justify-between border-white/10 border-b bg-background px-4 lg:hidden">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="h-9 w-9"
          aria-label={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
        >
          {isSidebarOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </Button>
        <h1 className="truncate font-medium text-sm">{metadata.title}</h1>
        <div className="w-9" /> {/* Spacer for balance */}
      </div>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        {/* Media Player Container - Centered with border radius */}
        <div className="bg-background py-4">
          <div className="mx-auto max-w-6xl px-4">
            <div className="overflow-hidden rounded-xl shadow-lg">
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
            </div>
          </div>
        </div>

        {/* Course Description */}
        <div className="mx-auto w-full max-w-6xl px-4 py-6">
          <CourseDescription slug={slug} />
        </div>
      </div>

      {/* Sidebar - Desktop (fixed width) & Mobile (slide-in) */}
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

      {/* Backdrop for mobile sidebar */}
      {isSidebarOpen && (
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
