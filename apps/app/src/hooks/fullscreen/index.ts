import { useCallback, useEffect, useRef, useState } from 'react';
import screenfull from 'screenfull';

interface UseScreenfullOptions {
  /**
   * Callback fired when fullscreen state changes
   */
  onFullscreenChange?: (isFullscreen: boolean) => void;

  /**
   * Callback fired when an error occurs
   */
  onError?: (error: Error) => void;

  /**
   * Whether to auto-exit fullscreen when the component unmounts
   * @default true
   */
  exitOnUnmount?: boolean;
}

/**
 * A production-grade hook for handling browser fullscreen API using screenfull
 * Provides cross-browser compatibility and proper error handling
 *
 * @example
 * ```tsx
 * const {
 *   elementRef,
 *   isFullscreen,
 *   toggleFullscreen,
 *   enterFullscreen,
 *   exitFullscreen,
 *   fullscreenSupported
 * } = useScreenfull();
 *
 * return (
 *   <div ref={elementRef} className="my-component">
 *     <button onClick={toggleFullscreen}>
 *       {isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
 *     </button>
 *   </div>
 * );
 * ```
 */
export function useScreenfull<T extends HTMLElement = HTMLDivElement>(
  options: UseScreenfullOptions = {}
) {
  const { onFullscreenChange, onError, exitOnUnmount = true } = options;

  const elementRef = useRef<T | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Check if fullscreen is supported
  const fullscreenSupported = screenfull.isEnabled;

  // Handle fullscreen change events
  useEffect(() => {
    const handleChange = () => {
      const fullscreenState = screenfull.isFullscreen;
      setIsFullscreen(fullscreenState);

      if (onFullscreenChange) {
        onFullscreenChange(fullscreenState);
      }
    };

    if (screenfull.isEnabled) {
      screenfull.on('change', handleChange);
      screenfull.on('error', (event) => {
        if (onError) {
          onError(new Error(`Fullscreen error: ${event}`));
        }
      });
    }

    return () => {
      if (screenfull.isEnabled) {
        screenfull.off('change', handleChange);
        screenfull.off('error', () => {
          // Intentionally empty - just removing the listener
        });
      }
    };
  }, [onFullscreenChange, onError]);

  // Handle errors in a consistent way
  const handleFullscreenError = useCallback(
    (err: unknown): false => {
      if (onError && err instanceof Error) {
        onError(err);
      } else if (onError) {
        onError(new Error('Unknown fullscreen error'));
      }
      return false;
    },
    [onError]
  );

  // Verify element is available for fullscreen
  const getFullscreenElement = useCallback((): T | null => {
    const element = elementRef.current;

    if (!element && onError) {
      onError(new Error('No element to make fullscreen'));
    }

    return element;
  }, [onError]);

  // Check if fullscreen is supported
  const checkFullscreenSupport = useCallback((): boolean => {
    if (!screenfull.isEnabled && onError) {
      onError(new Error('Fullscreen not supported'));
      return false;
    }
    return true;
  }, [onError]);

  /**
   * Toggle fullscreen state
   * @returns Promise that resolves when the fullscreen state has changed
   */
  const toggleFullscreen = useCallback(async () => {
    // Check support and get element
    if (!checkFullscreenSupport()) return false;
    const element = getFullscreenElement();
    if (!element) return false;

    try {
      // Toggle fullscreen state
      if (screenfull.isFullscreen) {
        await screenfull.exit();
      } else {
        await screenfull.request(element);
      }
      return true;
    } catch (err) {
      return handleFullscreenError(err);
    }
  }, [checkFullscreenSupport, getFullscreenElement, handleFullscreenError]);

  /**
   * Force entering fullscreen
   * @returns Promise that resolves when fullscreen is entered
   */
  const enterFullscreen = useCallback(async () => {
    // Check support and get element
    if (!checkFullscreenSupport()) return false;
    const element = getFullscreenElement();
    if (!element) return false;

    try {
      // Only request if not already in fullscreen
      if (!screenfull.isFullscreen) {
        await screenfull.request(element);
      }
      return true;
    } catch (err) {
      return handleFullscreenError(err);
    }
  }, [checkFullscreenSupport, getFullscreenElement, handleFullscreenError]);

  /**
   * Force exiting fullscreen
   * @returns Promise that resolves when fullscreen is exited
   */
  const exitFullscreen = useCallback(async () => {
    if (!screenfull.isEnabled || !screenfull.isFullscreen) {
      return true;
    }

    try {
      await screenfull.exit();
      return true;
    } catch (err) {
      return handleFullscreenError(err);
    }
  }, [handleFullscreenError]);

  // Clean up fullscreen on unmount
  useEffect(() => {
    return () => {
      if (exitOnUnmount && screenfull.isEnabled && screenfull.isFullscreen) {
        screenfull.exit().catch(() => {
          // Silent error handling on unmount
        });
      }
    };
  }, [exitOnUnmount]);

  return {
    elementRef,
    isFullscreen,
    toggleFullscreen,
    enterFullscreen,
    exitFullscreen,
    fullscreenSupported,
  };
}
