'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import { X } from 'lucide-react';
import { type JSX, useCallback, useEffect, useState } from 'react';
import ReactConfetti from 'react-confetti';

interface CourseEnrollmentCelebrationProps {
  courseTitle: string;
  onClose: () => void;
  onStartLearning?: () => void;
}

/**
 * A celebration component that displays confetti and a congratulatory message
 * when a user successfully enrolls in a course
 */
export const CourseEnrollmentCelebration = ({
  courseTitle,
  onClose,
  onStartLearning,
}: CourseEnrollmentCelebrationProps): JSX.Element => {
  const [dimensions, setDimensions] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
  });
  const [showConfetti, setShowConfetti] = useState(true);
  const [confettiRecycle, setConfettiRecycle] = useState(true);
  const [animationComplete, setAnimationComplete] = useState(false);

  // Update dimensions on window resize
  useEffect(() => {
    const handleResize = (): void => {
      setDimensions({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Stop confetti recycling after 4 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setConfettiRecycle(false);
    }, 4000);

    return () => clearTimeout(timer);
  }, []);

  // Hide confetti after it stops
  useEffect(() => {
    if (!confettiRecycle) {
      const timer = setTimeout(() => {
        setShowConfetti(false);
        setAnimationComplete(true);
      }, 2500);

      return () => clearTimeout(timer);
    }
    return undefined;
  }, [confettiRecycle]);

  // Handle close with animation
  const handleClose = useCallback(() => {
    setShowConfetti(false);
    setTimeout(onClose, 300);
  }, [onClose]);

  // Handle start learning button click
  const handleStartLearning = useCallback(() => {
    if (onStartLearning) {
      onStartLearning();
    } else {
      handleClose();
    }
  }, [onStartLearning, handleClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      {showConfetti && (
        <ReactConfetti
          width={dimensions.width}
          height={dimensions.height}
          recycle={confettiRecycle}
          numberOfPieces={200}
          tweenDuration={5000}
          gravity={0.1}
          initialVelocityY={10}
          confettiSource={{
            x: dimensions.width / 2,
            y: dimensions.height / 2,
            w: 0,
            h: 0,
          }}
          colors={[
            '#6e2fdc', // Primary purple
            '#af5bf7', // Secondary purple
            '#f3f4f6', // Light gray
            '#fbbf24', // Yellow
            '#34d399', // Green
          ]}
        />
      )}

      <div
        className={cn(
          'relative mx-4 max-w-md rounded-xl bg-background p-6 shadow-lg transition-all duration-500',
          animationComplete ? 'scale-100 opacity-100' : 'scale-95 opacity-0',
          'border border-purple-100 bg-gradient-to-br from-white to-white',
          'dark:border-purple-900/20 dark:from-gray-900 dark:to-gray-900'
        )}
      >
        <div className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-br from-[rgba(110,47,220,0.08)] to-transparent opacity-50" />

        <Button
          variant="ghost"
          size="icon"
          className="absolute top-2 right-2 h-8 w-8 rounded-full"
          onClick={handleClose}
          aria-label="Close celebration"
        >
          <X className="h-4 w-4" />
        </Button>

        <div className="mb-4 flex justify-center">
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
        </div>

        <h2 className="mb-2 text-center font-bold text-2xl">Welcome Aboard!</h2>

        <p className="mb-6 text-center text-muted-foreground">
          You've successfully enrolled in{' '}
          <span className="font-semibold text-foreground">{courseTitle}</span>.
          Your learning journey begins now!
        </p>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            className={cn(
              'flex-1',
              'bg-gradient-to-r from-[#6e2fdc] to-[#af5bf7]',
              'hover:from-[#5f28bd] hover:to-[#9f4de7]',
              'text-white',
              'shadow-purple-300/30 shadow-sm dark:shadow-purple-900/20'
            )}
            onClick={handleStartLearning}
          >
            Start Learning
          </Button>

          <Button variant="outline" className="flex-1" onClick={handleClose}>
            Explore More
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CourseEnrollmentCelebration;
