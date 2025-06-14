'use client';

import { BaseCelebration } from '@/components/global/base-celebration';
import { memo, useCallback } from 'react';

interface CourseEnrollmentCelebrationProps {
  courseTitle: string;
  onClose: () => void;
  onStartLearning?: () => void;
  onSecondaryButtonClick?: () => void;
  show: boolean;
}

/**
 * A celebration component that displays confetti and a congratulatory message
 * when a user successfully enrolls in a course
 */
export const CourseEnrollmentCelebration = memo(
  ({
    courseTitle,
    onClose,
    onStartLearning,
    onSecondaryButtonClick,
    show,
  }: CourseEnrollmentCelebrationProps) => {
    // Handle start learning button click
    const handleStartLearning = useCallback(() => {
      if (onStartLearning) {
        onStartLearning();
      } else {
        onClose();
      }
    }, [onStartLearning, onClose]);

    // Checkmark icon for the celebration
    const checkmarkIcon = (
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#6e2fdc] to-[#af5bf7] shadow-md shadow-purple-300/30 dark:shadow-purple-900/20">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-10 w-10 text-white"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M5 13l4 4L19 7"
          />
        </svg>
      </div>
    );

    // Description for enrollment celebration
    const description = (
      <p>
        You're now enrolled in{' '}
        <span className="font-semibold text-foreground">{courseTitle}</span>.
        Get ready to unlock new skills and achieve great things!
      </p>
    );

    return (
      <BaseCelebration
        title="Congratulations! 🎉"
        description={description}
        icon={checkmarkIcon}
        primaryButtonText="Start Learning"
        secondaryButtonText="Explore More"
        onPrimaryButtonClick={handleStartLearning}
        onSecondaryButtonClick={onSecondaryButtonClick || onClose}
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

CourseEnrollmentCelebration.displayName = 'CourseEnrollmentCelebration';

export default CourseEnrollmentCelebration;
