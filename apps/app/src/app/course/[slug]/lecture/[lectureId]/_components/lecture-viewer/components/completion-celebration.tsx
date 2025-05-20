'use client';

import { CourseCompletionCelebration } from '@/components/global/course-completion-celebration';
import { memo } from 'react';

interface CompletionCelebrationProps {
  showCompletionCelebration: boolean;
  courseTitle: string;
  onClose: () => void;
  onViewCertificate: () => void;
}

/**
 * Completion celebration component
 * Displays a celebration modal when the course is completed
 */
export const CompletionCelebration = memo(function CompletionCelebration({
  showCompletionCelebration,
  courseTitle,
  onClose,
  onViewCertificate,
}: CompletionCelebrationProps) {
  if (!showCompletionCelebration) {
    return null;
  }

  return (
    <CourseCompletionCelebration
      courseTitle={courseTitle}
      onClose={onClose}
      onViewCertificate={onViewCertificate}
    />
  );
});
