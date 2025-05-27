'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import { X } from 'lucide-react';
import dynamic from 'next/dynamic';
import {
  type JSX,
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

interface CourseCompletionCelebrationProps {
  courseTitle: string;
  onClose: () => void;
  onViewCertificate?: () => void;
  show: boolean;
}

const Confetti = dynamic(
  () => import('react-confetti').then((mod) => mod.default),
  { ssr: false }
);

const CelebrationContent = memo(
  ({
    courseTitle,
    onClose,
    onViewCertificate,
    onAnimationComplete,
    isExiting,
  }: {
    courseTitle: string;
    onClose: () => void;
    onViewCertificate?: () => void;
    onAnimationComplete: () => void;
    isExiting: boolean;
  }) => {
    useEffect(() => {
      const timer = setTimeout(onAnimationComplete, 100);
      return () => clearTimeout(timer);
    }, [onAnimationComplete]);

    return (
      <div
        className={cn(
          'relative mx-4 max-w-md rounded-xl bg-background p-6 shadow-lg transition-all duration-500',
          isExiting ? 'scale-95 opacity-0' : 'scale-100 opacity-100'
        )}
      >
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-2 right-2 h-8 w-8 rounded-full"
          onClick={onClose}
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
              'flex-1 bg-gradient-to-r from-purple-600 to-purple-400 text-white',
              'hover:from-purple-700 hover:to-purple-500'
            )}
            onClick={onClose}
          >
            Continue Learning
          </Button>

          <Button
            variant="outline"
            className="flex-1"
            onClick={onViewCertificate || onClose}
          >
            View Certificate
          </Button>
        </div>
      </div>
    );
  }
);

CelebrationContent.displayName = 'CelebrationContent';

export const CourseCompletionCelebration = memo(
  ({
    courseTitle,
    onClose,
    onViewCertificate,
    show,
  }: CourseCompletionCelebrationProps): JSX.Element | null => {
    const [dimensions, setDimensions] = useState({
      width: typeof window !== 'undefined' ? window.innerWidth : 0,
      height: typeof window !== 'undefined' ? window.innerHeight : 0,
    });

    const [isVisible, setIsVisible] = useState(false);
    const [showConfetti, setShowConfetti] = useState(false);
    const [isExiting, setIsExiting] = useState(false);
    const animationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Auto-dismiss animation timing constants
    const FADE_IN_DURATION_MS = 500; // Time for the modal to fade in

    // Clean up timeouts on unmount
    useEffect(() => {
      return () => {
        if (animationTimeoutRef.current) {
          clearTimeout(animationTimeoutRef.current);
        }
      };
    }, []);

    // Handle window resize
    useEffect(() => {
      if (!show) return;

      const handleResize = () => {
        setDimensions({
          width: window.innerWidth,
          height: window.innerHeight,
        });
      };

      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }, [show]);

    // Handle show/hide animation with proper timing
    useEffect(() => {
      if (show) {
        // Reset exit state if showing again
        setIsExiting(false);

        // Show the modal and confetti
        setIsVisible(true);
        setShowConfetti(true);
      } else if (isVisible && !isExiting) {
        // Start exit animation sequence
        setIsExiting(true);

        // Delay hiding elements to allow for exit animations
        animationTimeoutRef.current = setTimeout(() => {
          setIsVisible(false);
          setShowConfetti(false);
          setIsExiting(false);
        }, FADE_IN_DURATION_MS); // Match this with CSS animation duration
      }
    }, [show, isVisible, isExiting]);

    const handleAnimationComplete = useCallback(() => {
      if (!show || isExiting) {
        setShowConfetti(false);
      }
    }, [show, isExiting]);

    // Don't render anything if not visible and no confetti
    if (!isVisible && !showConfetti) return null;

    return (
      <div
        className={cn(
          'fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm transition-opacity duration-500',
          !show || isExiting ? 'pointer-events-none opacity-0' : 'opacity-100'
        )}
      >
        {showConfetti && (
          <Confetti
            width={dimensions.width}
            height={dimensions.height}
            recycle={show}
            numberOfPieces={show ? 500 : 0}
            gravity={0.15}
            colors={[
              '#6e2fdc',
              '#af5bf7',
              '#f3f4f6',
              '#fbbf24',
              '#34d399',
              '#60a5fa',
            ]}
            onConfettiComplete={() => setShowConfetti(show)}
          />
        )}

        {isVisible && (
          <CelebrationContent
            courseTitle={courseTitle}
            onClose={onClose}
            onViewCertificate={onViewCertificate}
            onAnimationComplete={handleAnimationComplete}
            isExiting={isExiting}
          />
        )}
      </div>
    );
  }
);

CourseCompletionCelebration.displayName = 'CourseCompletionCelebration';
