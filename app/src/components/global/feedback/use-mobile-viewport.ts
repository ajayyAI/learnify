'use client';

import { useEffect, useState } from 'react';

/**
 * Hook to handle mobile viewport changes when keyboard appears/disappears
 * Returns the current viewport height and whether keyboard is likely open
 */
export function useMobileViewport() {
  const [viewportHeight, setViewportHeight] = useState<number>(0);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const initialHeight = window.innerHeight;
    setViewportHeight(initialHeight);

    const handleResize = () => {
      const currentHeight = window.innerHeight;
      setViewportHeight(currentHeight);

      // Detect if keyboard is likely open (height reduced by more than 150px)
      const heightDifference = initialHeight - currentHeight;
      setIsKeyboardOpen(heightDifference > 150);
    };

    window.addEventListener('resize', handleResize);

    // Also listen for visual viewport changes (better for mobile keyboards)
    if ('visualViewport' in window) {
      const visualViewport = window.visualViewport;
      if (!visualViewport) return;
      visualViewport.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
        visualViewport.removeEventListener('resize', handleResize);
      };
    }

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return { viewportHeight, isKeyboardOpen };
}
