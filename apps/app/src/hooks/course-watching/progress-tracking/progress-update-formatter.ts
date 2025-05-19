'use client';

import type { UpdateLessonProgressRequest } from '@learnify/types';

/**
 * Standard progress update formats for different scenarios
 */
export const ProgressUpdateFormatter = {
  /**
   * Format a progress update for video content
   *
   * @param progressPercentage - Percentage of video watched (0-100)
   * @param lastPositionSeconds - Current position in seconds
   * @param timeSpentSeconds - Total time spent in seconds (optional)
   * @param watchedSeconds - Total seconds actually watched (optional)
   * @param isCompleted - Whether the video is considered complete
   * @returns Formatted progress update object
   */
  formatVideoProgress({
    progressPercentage,
    lastPositionSeconds,
    isCompleted = false,
  }: {
    progressPercentage: number;
    lastPositionSeconds: number;
    timeSpentSeconds?: number;
    watchedSeconds?: number;
    isCompleted?: boolean;
  }): UpdateLessonProgressRequest {
    return {
      progressPercentage: Math.max(
        0,
        Math.min(100, Math.round(progressPercentage))
      ),
      lastPositionSeconds: Math.max(0, Math.round(lastPositionSeconds)),
      isCompleted,
    };
  },

  /**
   * Format a progress update for document content
   *
   * @param isCompleted - Whether the document is considered complete
   * @param progressPercentage - Percentage of document read (0-100)
   * @returns Formatted progress update object
   */
  formatDocumentProgress({
    isCompleted = false,
    progressPercentage = isCompleted ? 100 : 0,
  }: {
    isCompleted?: boolean;
    progressPercentage?: number;
  }): UpdateLessonProgressRequest {
    return {
      isCompleted,
      progressPercentage: Math.max(
        0,
        Math.min(100, Math.round(progressPercentage))
      ),
    };
  },

  /**
   * Format a document completion update
   *
   * @returns Formatted progress update object for completed document
   */
  formatDocumentCompletion(): UpdateLessonProgressRequest {
    return {
      isCompleted: true,
      progressPercentage: 100,
    };
  },

  /**
   * Validate and sanitize a progress update object
   *
   * @param data - Raw progress update data
   * @returns Sanitized progress update object
   */
  sanitizeProgressUpdate(
    data: UpdateLessonProgressRequest
  ): UpdateLessonProgressRequest {
    const sanitized: UpdateLessonProgressRequest = {
      ...data,
    };

    // Ensure progressPercentage is valid
    if (sanitized.progressPercentage != null) {
      sanitized.progressPercentage = Math.max(
        0,
        Math.min(100, Math.round(Number(sanitized.progressPercentage) || 0))
      );
    }

    // Ensure lastPositionSeconds is valid
    if (sanitized.lastPositionSeconds != null) {
      sanitized.lastPositionSeconds = Math.max(
        0,
        Math.round(Number(sanitized.lastPositionSeconds) || 0)
      );
    }

    return sanitized;
  },
};
