'use client';

import { useCourseDetails, useCourseStructure } from '@/hooks/course-watching';
import { memo, useCallback, useMemo } from 'react';
import {
  CourseContent,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from './components';

interface CourseDescriptionProps {
  slug: string;
}

/**
 * CourseDescription component displays detailed information about a course
 * Optimized with memoization and component breakdown for better performance
 */
export const CourseDescription = memo(function CourseDescription({
  slug,
}: CourseDescriptionProps) {
  // Fetch course details with optimized data fetching
  const {
    data: courseDetails,
    isLoading: isCourseDetailsLoading,
    error: courseDetailsError,
  } = useCourseDetails(slug);

  // Fetch course structure with optimized data fetching
  const {
    data: courseStructure,
    isLoading: isStructureLoading,
    error: structureError,
  } = useCourseStructure(slug);

  // Memoize loading and error states to prevent unnecessary calculations
  const isLoading = useMemo(() => {
    return isCourseDetailsLoading || isStructureLoading;
  }, [isCourseDetailsLoading, isStructureLoading]);

  const error = useMemo(() => {
    return courseDetailsError || structureError;
  }, [courseDetailsError, structureError]);

  // Memoize error message to prevent unnecessary string operations
  const errorMessage = useMemo(() => {
    if (!error) return '';
    return (
      error.message || 'An error occurred while loading the course information.'
    );
  }, [error]);

  // Create a stable reference to the refresh handler
  const handleRefresh = useCallback(() => {
    window.location.reload();
  }, []);

  // Render appropriate component based on state
  if (isLoading) {
    return <LoadingSkeleton />;
  }

  if (error) {
    return <ErrorState message={errorMessage} onRetry={handleRefresh} />;
  }

  if (!courseDetails) {
    return <EmptyState />;
  }

  return (
    <CourseContent
      courseDetails={courseDetails}
      courseStructure={courseStructure}
    />
  );
});

// Add display name for better debugging
CourseDescription.displayName = 'CourseDescription';
