'use client';

import { useCourseWatching } from '@/hooks/course-watching';
import { useLectureUIStore } from '@/store/lecture';
import { useRouter } from 'next/navigation';
import { memo, useCallback, useEffect, useState } from 'react';

import type { CourseAccessStatus } from '@learnify/types';
import type { LessonDetails } from '@learnify/types';
// Import smaller components
import LoadingSkelton from '../loading-skelton';
import { CompletionCelebration } from './components/completion-celebration';
import { ErrorState } from './components/error-state';
import { MainContent } from './components/main-content';
import { MobileSidebarToggle } from './components/mobile-sidebar-toggle';
import { SidebarContainer } from './components/sidebar-container';

interface LectureViewerProps {
  slug: string;
  initialLectureId: string;
}

/**
 * Main lecture viewing component
 * Handles course data loading, navigation, and rendering of lecture content
 * Uses optimized API endpoints for better performance
 */
function LectureViewer({ slug, initialLectureId }: LectureViewerProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const router = useRouter();

  // Use Zustand store for fullscreen state
  const {
    isFullscreen,
    setFullscreen,
    toggleSidebar: toggleSidebarState,
    setSidebarOpen,
  } = useLectureUIStore();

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
    toggleSidebarState();
    setIsSidebarOpen((prev) => !prev);
  }, [toggleSidebarState]);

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
      <ErrorState
        error={
          error ||
          new Error('An error occurred while loading the course information.')
        }
      />
    );
  }

  // Render the lecture viewing interface
  return (
    <div className="flex h-screen flex-col bg-background lg:flex-row">
      {/* Course Completion Celebration */}
      <CompletionCelebration
        showCompletionCelebration={showCompletionCelebration}
        courseTitle={metadata.title}
        onClose={handleCloseCompletionCelebration}
        onViewCertificate={handleViewCertificate}
      />

      {/* Mobile Header with Sidebar Toggle - Hide when in fullscreen mode */}
      {!isFullscreen && !isSidebarOpen && (
        <MobileSidebarToggle
          isSidebarOpen={isSidebarOpen}
          toggleSidebar={toggleSidebar}
        />
      )}

      {/* Main Content */}
      <MainContent
        isFullscreen={isFullscreen}
        isNavigating={isNavigating}
        lectureId={lectureIdToUse || ''}
        courseSlug={slug}
        accessStatus={accessStatus as CourseAccessStatus}
        onPrevious={onPrevious}
        onNext={onNext}
        hasPrevious={hasPrevious}
        hasNext={hasNext}
        lessonDetails={lessonDetails as LessonDetails}
        isLessonLoading={isLessonLoading}
        lessonError={lessonError}
        nextLessonSummary={nextLessonSummary}
        prevLessonSummary={prevLessonSummary}
        updateLessonProgress={updateLessonProgress}
        handleFullscreenChange={handleFullscreenChange}
      />

      {/* Sidebar - Desktop & Mobile - Hide when in fullscreen mode */}
      {!isFullscreen && (
        <SidebarContainer
          slug={slug}
          activeLectureId={lectureIdToUse ?? ''}
          isSidebarOpen={isSidebarOpen}
          toggleSidebar={toggleSidebar}
          onLectureChange={(lectureId) => {
            handleLectureChange(lectureId);
            // Close sidebar on mobile after navigation
            if (window.innerWidth < 1024) {
              setIsSidebarOpen(false);
            }
          }}
        />
      )}
    </div>
  );
}

/**
 * Optimized LectureViewer component with memoization
 * This prevents unnecessary re-renders when parent components change
 */
export default memo(LectureViewer);
