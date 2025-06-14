'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import dynamic from 'next/dynamic';
import {
  type JSX,
  type ReactNode,
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

// Dynamically import Confetti to reduce initial bundle size
const Confetti = dynamic(
  () => import('react-confetti').then((mod) => mod.default),
  { ssr: false }
);

export interface BaseCelebrationProps {
  title: string;
  description: ReactNode;
  icon: ReactNode;
  primaryButtonText: string;
  secondaryButtonText: string;
  onPrimaryButtonClick: () => void;
  onSecondaryButtonClick: () => void;
  onClose: () => void;
  show: boolean;
  confettiColors?: string[];
}

/**
 * A base celebration component that handles animations, confetti, and modal structure
 * to be extended by specific celebration components
 */
export const BaseCelebration = memo(
  ({
    title,
    description,
    icon,
    primaryButtonText,
    secondaryButtonText,
    onPrimaryButtonClick,
    onSecondaryButtonClick,
    onClose,
    show,
    confettiColors = [
      '#6e2fdc', // Primary purple
      '#af5bf7', // Secondary purple
      '#f3f4f6', // Light gray
      '#fbbf24', // Gold
      '#34d399', // Green
      '#60a5fa', // Blue
    ],
  }: BaseCelebrationProps): JSX.Element | null => {
    const [dimensions, setDimensions] = useState({
      width: typeof window !== 'undefined' ? window.innerWidth : 0,
      height: typeof window !== 'undefined' ? window.innerHeight : 0,
    });

    const [isVisible, setIsVisible] = useState(false);
    const [showConfetti, setShowConfetti] = useState(false);
    const [isExiting, setIsExiting] = useState(false);
    const animationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Animation timing constants
    const FADE_IN_DURATION_MS = 500; // Time for the modal to fade in

    // Clean up timeouts and restore scroll on unmount
    useEffect(() => {
      return () => {
        // Always restore scroll when component unmounts
        document.body.style.overflow = '';

        // Clear any pending timeouts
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

        // Prevent scrolling when modal is open
        document.body.style.overflow = 'hidden';
      } else if (isVisible && !isExiting) {
        // Start exit animation sequence
        setIsExiting(true);

        // Delay hiding elements to allow for exit animations
        animationTimeoutRef.current = setTimeout(() => {
          setIsVisible(false);
          setShowConfetti(false);
          setIsExiting(false);

          // Restore scrolling
          document.body.style.overflow = '';
        }, FADE_IN_DURATION_MS); // Match this with CSS animation duration
      }
    }, [show, isVisible, isExiting]);

    // Handle close with animation and ensure cleanup
    const handleClose = useCallback(() => {
      // Force cleanup of any existing timeouts
      if (animationTimeoutRef.current) {
        clearTimeout(animationTimeoutRef.current);
      }

      // Immediately restore scrolling when user initiates close
      document.body.style.overflow = '';

      // Call the onClose handler
      onClose();
    }, [onClose]);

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
            recycle={false}
            numberOfPieces={500}
            gravity={0.15}
            wind={0.01}
            friction={0.99}
            colors={confettiColors}
          />
        )}

        {isVisible && (
          <div
            className={cn(
              'relative mx-4 max-w-md rounded-xl bg-background p-6 shadow-lg transition-all duration-500',
              isExiting ? 'scale-95 opacity-0' : 'scale-100 opacity-100',
              'border border-border',
              'dark:border-border dark:bg-background'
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

            <div className="mb-4 flex justify-center">{icon}</div>

            <h2 className="mb-2 text-center font-bold text-2xl">{title}</h2>

            <div className="mb-6 text-center text-muted-foreground">
              {description}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                className={cn(
                  'flex-1',
                  'bg-gradient-to-r from-[#6e2fdc] to-[#af5bf7]',
                  'hover:from-[#5f28bd] hover:to-[#9f4de7]',
                  'text-white',
                  'shadow-purple-300/30 shadow-sm dark:shadow-purple-900/20'
                )}
                onClick={onPrimaryButtonClick}
              >
                {primaryButtonText}
              </Button>

              <Button
                variant="outline"
                className="flex-1"
                onClick={onSecondaryButtonClick}
              >
                {secondaryButtonText}
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }
);

BaseCelebration.displayName = 'BaseCelebration';
