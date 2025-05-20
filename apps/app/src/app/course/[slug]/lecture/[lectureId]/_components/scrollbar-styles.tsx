'use client';

import { memo } from 'react';

interface ScrollbarStylesProps {
  variant?: 'light' | 'dark';
  width?: number;
}

/**
 * Unified scrollbar styles component for both sidebar and content areas
 * Provides consistent scrollbar styling across the application
 *
 * @param props Component properties
 * @param props.variant 'light' for light backgrounds, 'dark' for dark backgrounds
 * @param props.width Width of the scrollbar in pixels
 * @returns JSX component with global styles for scrollbars
 */
export const ScrollbarStyles = memo(function ScrollbarStyles({
  variant = 'light',
  width = 6,
}: ScrollbarStylesProps) {
  // Set colors based on variant
  const thumbColor =
    variant === 'light'
      ? 'rgba(100, 100, 100, 0.2)'
      : 'rgba(255, 255, 255, 0.1)';

  const thumbHoverColor =
    variant === 'light'
      ? 'rgba(100, 100, 100, 0.4)'
      : 'rgba(255, 255, 255, 0.2)';

  // Generate class name based on variant
  const className =
    variant === 'light' ? 'content-scrollbar' : 'sidebar-scrollbar';

  return (
    <style jsx global>{`
      /* Production-standard scrollbar styling */
      .${className} {
        /* Firefox */
        scrollbar-width: thin;
        scrollbar-color: ${thumbColor} transparent;
      }
      
      /* Chrome, Edge, Safari */
      .${className}::-webkit-scrollbar {
        width: ${width}px;
        height: ${width}px;
      }
      
      .${className}::-webkit-scrollbar-track {
        background: transparent;
      }
      
      .${className}::-webkit-scrollbar-thumb {
        background-color: ${thumbColor};
        border-radius: ${width / 2}px;
        transition: background-color 0.2s ease;
      }
      
      .${className}::-webkit-scrollbar-thumb:hover {
        background-color: ${thumbHoverColor};
      }
      
      /* Subtle hover effect for content scrollbar */
      ${
        variant === 'light'
          ? `
      @media (min-width: 1024px) {
        .${className}::-webkit-scrollbar-thumb {
          background-color: rgba(100, 100, 100, 0.1);
        }
        
        .${className}:hover::-webkit-scrollbar-thumb {
          background-color: ${thumbColor};
        }
      }
      `
          : ''
      }
    `}</style>
  );
});
