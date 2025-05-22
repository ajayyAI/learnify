'use client';

import type { DocumentContentProps } from '@/hooks/course-watching';
import { memo } from 'react';
import { DocumentViewer } from '../../document-viewer';

/**
 * Thin wrapper for document content that uses the enhanced progress hook
 */
export const DocumentContent = memo(function DocumentContent({
  lesson,
  progress,
  navigation,
  fullscreen,
}: DocumentContentProps) {
  if (!lesson.content) return null;

  return (
    <div
      ref={progress.documentProps.ref}
      onScroll={progress.documentProps.onScroll}
      className="transition-opacity duration-300"
    >
      <DocumentViewer
        content={lesson.content?.body || ''}
        lessonTitle={lesson.title}
        isFullscreen={fullscreen.isFullscreen}
        onFullscreenChange={fullscreen.onFullscreenChange}
        onPrevious={navigation.onPrevious}
        onNext={navigation.onNext}
        disablePrevious={navigation.disablePrevious}
        disableNext={navigation.disableNext}
        isCompleted={progress.isCompleted}
        onRequestComplete={progress.markComplete}
      />
    </div>
  );
});
