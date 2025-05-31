'use client';

import { EnrollmentStatus } from '@learnify/types';
import { useEffect, useRef } from 'react';
import { useCelebratedCoursesStore } from './use-celebrated-courses-store';

/**
 * Hook to sync course completion status from the course details response
 * This ensures that completion status is consistent across devices
 *
 * @param courseId - The ID of the course
 * @param enrollment - The enrollment details from the course details response
 * @param isEnrolled - Whether the user is enrolled in the course
 */
export function useCourseCompletionSync(
  courseId: string,
  enrollment?: {
    id: string;
    status: EnrollmentStatus;
    progressPercentage: number;
    completedAt: string | null;
  } | null,
  isEnrolled = false
) {
  const { hasCelebrated, markCourseAsCelebrated } = useCelebratedCoursesStore();
  const processedRef = useRef<string | null>(null);

  useEffect(() => {
    // Skip if not enrolled or no enrollment data
    if (!isEnrolled || !enrollment || !courseId) return;

    // Create a fingerprint of the current enrollment state
    const enrollmentFingerprint = JSON.stringify({
      courseId,
      status: enrollment.status,
      progressPercentage: enrollment.progressPercentage,
      completedAt: enrollment.completedAt,
    });

    // Skip if we've already processed this exact state
    if (processedRef.current === enrollmentFingerprint) return;

    // If the enrollment is marked as completed on the server
    // and we haven't celebrated it locally, mark it as celebrated
    if (
      enrollment.status === EnrollmentStatus.COMPLETED &&
      enrollment.progressPercentage === 100 &&
      enrollment.completedAt &&
      !hasCelebrated(courseId)
    ) {
      markCourseAsCelebrated(courseId);
    }

    // Update the fingerprint
    processedRef.current = enrollmentFingerprint;
  }, [courseId, enrollment, isEnrolled, hasCelebrated, markCourseAsCelebrated]);
}
