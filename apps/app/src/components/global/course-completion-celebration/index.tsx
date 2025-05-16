'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import { X } from 'lucide-react';
import { type JSX, useCallback, useEffect, useState } from 'react';
import ReactConfetti from 'react-confetti';

interface CourseCompletionCelebrationProps {
  courseTitle: string;
  onClose: () => void;
  onViewCertificate?: () => void;
}

/**
 * A celebration component that displays confetti and a congratulatory message
 * when a user completes a course
 */
export const CourseCompletionCelebration = ({
  courseTitle,
  onClose,
  onViewCertificate,
}: CourseCompletionCelebrationProps): JSX.Element => {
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

  // Stop confetti recycling after 5 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setConfettiRecycle(false);
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  // Hide confetti after it stops
  useEffect(() => {
    if (!confettiRecycle) {
      const timer = setTimeout(() => {
        setShowConfetti(false);
        setAnimationComplete(true);
      }, 3000);

      return () => clearTimeout(timer);
    }
    return undefined;
  }, [confettiRecycle]);

  // Handle close with animation
  const handleClose = useCallback(() => {
    setShowConfetti(false);
    setTimeout(onClose, 300);
  }, [onClose]);

  // Handle view certificate button click
  const handleViewCertificate = useCallback(() => {
    if (onViewCertificate) {
      onViewCertificate();
    } else {
      handleClose();
    }
  }, [onViewCertificate, handleClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      {showConfetti && (
        <ReactConfetti
          width={dimensions.width}
          height={dimensions.height}
          recycle={confettiRecycle}
          numberOfPieces={500}
          gravity={0.15}
          colors={[
            '#6e2fdc', // Primary purple
            '#af5bf7', // Secondary purple
            '#f3f4f6', // Light gray
            '#fbbf24', // Yellow
            '#34d399', // Green
            '#60a5fa', // Blue
          ]}
        />
      )}

      <div
        className={cn(
          'relative mx-4 max-w-md rounded-xl bg-background p-6 shadow-lg transition-opacity duration-300',
          animationComplete ? 'opacity-100' : 'opacity-0'
        )}
      >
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
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 to-purple-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-10 w-10 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-label="Success checkmark"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
        </div>

        <h2 className="mb-2 text-center font-bold text-2xl">
          Congratulations!
        </h2>

        <p className="mb-6 text-center text-muted-foreground">
          You've successfully completed{' '}
          <span className="font-semibold text-foreground">{courseTitle}</span>.
          Your dedication and hard work have paid off!
        </p>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            className={cn(
              'bg-gradient-to-r',
              'flex-1',
              'from-purple-600',
              'hover:from-purple-700',
              'hover:to-purple-500',
              'text-white',
              'to-purple-400'
            )}
            onClick={handleClose}
          >
            Continue Learning
          </Button>

          <Button
            variant="outline"
            className="flex-1"
            onClick={handleViewCertificate}
          >
            View Certificate
          </Button>
        </div>
      </div>
    </div>
  );
};
