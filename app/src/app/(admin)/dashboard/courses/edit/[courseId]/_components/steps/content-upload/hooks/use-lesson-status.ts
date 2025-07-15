import type { Lesson } from '@/hooks/course-form/schema';
import { useCallback } from 'react';
import type { VideoUploadState } from './use-video-upload-service';

export type LessonStatus =
  | 'empty'
  | 'preparing'
  | 'uploading'
  | 'processing'
  | 'ready'
  | 'failed';

export interface LessonStatusInfo {
  status: LessonStatus;
  progress?: number;
  error?: string;
  canUpload: boolean;
  canRetry: boolean;
}

/**
 * Clean status derivation logic - single source of truth
 */
export function useLessonStatus() {
  const getLessonStatus = useCallback(
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    (lesson: Lesson, uploadState: VideoUploadState): LessonStatusInfo => {
      // Priority 1: Active upload state (highest priority)
      if (uploadState.status !== 'idle') {
        switch (uploadState.status) {
          case 'preparing':
            return {
              status: 'preparing',
              progress: 0,
              canUpload: false,
              canRetry: false,
            };

          case 'uploading':
            return {
              status: 'uploading',
              progress: uploadState.progress,
              canUpload: false,
              canRetry: false,
            };

          case 'processing':
            return {
              status: 'processing',
              progress: 100,
              canUpload: false,
              canRetry: false,
            };

          case 'success':
            return {
              status: 'processing', // Show processing until server confirms
              progress: 100,
              canUpload: false,
              canRetry: false,
            };

          case 'error':
            return {
              status: 'failed',
              error: uploadState.error,
              canUpload: true,
              canRetry: true,
            };

          default:
            return {
              status: 'empty',
              canUpload: true,
              canRetry: false,
            };
        }
      }

      // Priority 2: Existing content from server
      if (lesson.content) {
        if (
          lesson.contentType === 'VIDEO' &&
          lesson.content.contentType === 'VIDEO'
        ) {
          const videoContent = lesson.content;

          if (videoContent.mediaAssetId) {
            switch (videoContent.processingStatus) {
              case 'READY':
                return {
                  status: 'ready',
                  canUpload: true, // Allow re-upload
                  canRetry: false,
                };

              case 'PROCESSING':
              case 'PENDING':
                return {
                  status: 'processing',
                  canUpload: false,
                  canRetry: false,
                };

              case 'FAILED':
                return {
                  status: 'failed',
                  error: 'Video processing failed',
                  canUpload: true,
                  canRetry: true,
                };

              default:
                return {
                  status: 'processing',
                  canUpload: false,
                  canRetry: false,
                };
            }
          }
        }

        if (
          lesson.contentType === 'DOCUMENT' &&
          lesson.content.contentType === 'DOCUMENT'
        ) {
          const hasContent = lesson.content.body?.trim();
          return {
            status: hasContent ? 'ready' : 'empty',
            canUpload: true,
            canRetry: false,
          };
        }
      }

      // Priority 3: Default empty state
      return {
        status: 'empty',
        canUpload: true,
        canRetry: false,
      };
    },
    []
  );

  return { getLessonStatus };
}
