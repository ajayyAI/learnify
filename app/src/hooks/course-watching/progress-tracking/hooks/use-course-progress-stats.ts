'use client';

import { useMemo } from 'react';
import type { useTransformedCourseStructure } from '../../use-transformed-course-structure';
import { useProgressStore } from '../store';
import type { CourseProgressSummary } from '../types';

/**
 * Custom hook to calculate accurate course progress based on both the progress store data
 * and the course structure data.
 *
 * @param courseId - The ID of the course to calculate progress for
 * @param transformedStructure - The transformed course structure (optional)
 * @returns CourseProgressSummary containing completedLessons, totalLessons, and progressPercentage
 */
export function useCourseProgressStats(
  courseId?: string,
  transformedStructure?: ReturnType<typeof useTransformedCourseStructure>
): CourseProgressSummary {
  const progressData = useProgressStore((state) => state.progressData);

  return useMemo(() => {
    // If we have a transformed structure, use it for the total lesson count
    const totalLessons = transformedStructure?.totalLessons || 0;

    // If we don't have a courseId or transformedStructure, fall back to counting lessons in the store
    if (!courseId && !transformedStructure) {
      const lessonIds = Object.keys(progressData);
      const storeTotal = lessonIds.length;

      if (storeTotal === 0) {
        return { completedLessons: 0, totalLessons: 0, progressPercentage: 0 };
      }

      // Count completed lessons (either marked as completed or with progress >= 95%)
      const completed = lessonIds.filter((lessonId) => {
        const progress = progressData[lessonId];
        return (
          progress?.isCompleted || (progress?.progressPercentage ?? 0) >= 95
        );
      }).length;

      // Calculate overall progress percentage
      const percentage =
        storeTotal > 0 ? Math.round((completed / storeTotal) * 100) : 0;

      return {
        completedLessons: completed,
        totalLessons: storeTotal,
        progressPercentage: percentage,
      };
    }

    // Filter progress data by courseId if provided
    const courseLessons = courseId
      ? Object.values(progressData).filter((data) => data.courseId === courseId)
      : Object.values(progressData);

    // Count completed lessons
    const completedLessons = courseLessons.filter(
      (data) => data.isCompleted || data.progressPercentage >= 95
    ).length;

    // Use the total from transformed structure if available, otherwise use the count from progress data
    const effectiveTotalLessons = totalLessons || courseLessons.length;

    // Calculate progress percentage
    const progressPercentage =
      effectiveTotalLessons > 0
        ? Math.round((completedLessons / effectiveTotalLessons) * 100)
        : 0;

    return {
      completedLessons,
      totalLessons: effectiveTotalLessons,
      progressPercentage,
    };
  }, [progressData, courseId, transformedStructure]);
}
