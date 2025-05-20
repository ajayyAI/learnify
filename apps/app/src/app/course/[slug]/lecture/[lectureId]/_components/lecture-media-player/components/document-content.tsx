'use client';

import { ProgressUpdateFormatter } from '@/hooks/course-watching/progress-tracking/progress-update-formatter';
import { memo } from 'react';
import { DocumentViewer } from '../../document-viewer';
import type { DocumentContentProps } from '../types';

/**
 * Document content component for the media player
 */
export const DocumentContent = memo(function DocumentContent({
  lessonData,
  lectureId,
  isFullscreen,
  onFullscreenChange,
  onPrevious,
  onNext,
  disablePrevious,
  disableNext,
  onProgressUpdate,
}: DocumentContentProps) {
  if (!lessonData?.content) {
    return null;
  }

  return (
    <div className="transition-opacity duration-300">
      <DocumentViewer
        content={lessonData.content.body || ''}
        disableNext={disableNext}
        disablePrevious={disablePrevious}
        lessonTitle={lessonData.title}
        isFullscreen={isFullscreen}
        onFullscreenChange={onFullscreenChange}
        onNext={onNext}
        onPrevious={onPrevious}
        isCompleted={lessonData.progress?.isCompleted || false}
        onProgressUpdate={() => {
          // Manual completion - directly call the parent's progress update
          if (onProgressUpdate && lessonData?.content) {
            onProgressUpdate(
              lectureId,
              ProgressUpdateFormatter.formatDocumentCompletion()
            );
          }
        }}
      />
    </div>
  );
});
