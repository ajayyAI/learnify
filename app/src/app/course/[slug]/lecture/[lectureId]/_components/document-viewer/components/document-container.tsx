'use client';

import { cn } from '@/lib/utils';
import { memo } from 'react';
import type { DocumentContainerProps } from '../types';

/**
 * Container component for the document viewer
 */
export const DocumentContainer = memo(function DocumentContainer({
  isFullscreenActive,
  fullscreenRef,
  children,
}: DocumentContainerProps) {
  return (
    <div
      ref={fullscreenRef}
      className={cn(
        'w-full',
        'aspect-video',
        'bg-gradient-to-b',
        'from-black/95',
        'group',
        'relative',
        'to-black/90',
        'overflow-hidden rounded-lg border border-white/20',
        isFullscreenActive && 'h-screen rounded-none'
      )}
    >
      {children}

      <style jsx global>{`
        /* Custom scrollbar styling for document viewer */
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: rgba(255, 255, 255, 0.1) transparent;
        }
        
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(255, 255, 255, 0.1);
          border-radius: 4px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
});
