'use client';

import { BaseCelebration } from '@/components/global/base-celebration';
import { LearnifyLogo } from '@/icons/learnify-logo';
import { memo, useCallback } from 'react';

interface CourseCompletionCelebrationProps {
  courseTitle: string;
  onClose: () => void;
  onViewCertificate?: () => void;
  show: boolean;
}

/**
 * A celebration component that displays when a user completes a course
 */
export const CourseCompletionCelebration = memo(
  ({
    courseTitle,
    onClose,
    onViewCertificate,
    show,
  }: CourseCompletionCelebrationProps) => {
    const handleViewCertificate = useCallback(() => {
      if (onViewCertificate) {
        onViewCertificate();
      } else {
        onClose();
      }
    }, [onViewCertificate, onClose]);

    // Logo icon for the celebration
    const logoIcon = (
      <div className="flex h-20 w-20 items-center justify-center rounded-full border border-gray-200 bg-white shadow-md dark:border-gray-700 dark:bg-gray-800">
        <LearnifyLogo
          className="h-10 w-10"
          aria-label="Learnify achievement"
        />
      </div>
    );

    // Description with course title
    const description = (
      <p>
        You've successfully completed{' '}
        <span className="font-semibold text-foreground">{courseTitle}</span>.
        Your dedication and hard work have paid off!
      </p>
    );

    return (
      <BaseCelebration
        title="Congratulations!"
        description={description}
        icon={logoIcon}
        primaryButtonText="Continue Learning"
        secondaryButtonText="View Certificate"
        onPrimaryButtonClick={onClose}
        onSecondaryButtonClick={handleViewCertificate}
        onClose={onClose}
        show={show}
        confettiColors={[
          '#6e2fdc', // Primary purple
          '#af5bf7', // Secondary purple
          '#f3f4f6', // Light gray
          '#fbbf24', // Gold
          '#34d399', // Green
          '#60a5fa', // Blue
        ]}
      />
    );
  }
);

CourseCompletionCelebration.displayName = 'CourseCompletionCelebration';
