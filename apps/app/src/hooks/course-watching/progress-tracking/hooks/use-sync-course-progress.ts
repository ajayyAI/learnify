'use client';

import { ContentType } from '@learnify/types';
import { useCallback, useEffect, useRef } from 'react';
import type { useTransformedCourseStructure } from '../../use-transformed-course-structure';
import { useProgressStore } from '../store';
import type {
  DocumentProgressData,
  ProgressData,
  VideoProgressData,
} from '../types';

// Threshold for considering a local update recent enough to be an optimistic update
// that should be preserved against a server state showing no progress.
const OPTIMISTIC_UPDATE_THRESHOLD_MS = 5 * 60 * 1000; // 5 minutes
const RECENT_COMPLETION_THRESHOLD_MS = 30 * 1000; // 30 seconds for recent completion override

export function useSyncCourseProgress(
  transformedStructure:
    | ReturnType<typeof useTransformedCourseStructure>
    | null
    | undefined,
  courseId: string,
  isEnrolled = false
) {
  const { getProgress, updateProgress } = useProgressStore();
  const processedStructureRef = useRef<string | null>(null);

  const updateVideoProgress = useCallback(
    ({
      courseId,
      lessonId,
      apiProgress,
      localProgress,
      durationSeconds,
    }: {
      courseId: string;
      lessonId: string;
      apiProgress: { isCompleted: boolean; progressPercentage: number };
      localProgress: ProgressData | undefined;
      durationSeconds?: number;
    }) => {
      const videoData: Partial<VideoProgressData> = {
        courseId,
        contentType: ContentType.VIDEO,
        isCompleted: apiProgress.isCompleted,
        progressPercentage: apiProgress.progressPercentage,
        timeSpentMs: localProgress?.timeSpentMs || 0,
        lastPosition:
          localProgress?.contentType === ContentType.VIDEO
            ? (localProgress as VideoProgressData).lastPosition
            : 0,
        duration:
          durationSeconds ||
          (localProgress?.contentType === ContentType.VIDEO
            ? (localProgress as VideoProgressData).duration
            : 0),
        watchedSegments:
          localProgress?.contentType === ContentType.VIDEO
            ? (localProgress as VideoProgressData).watchedSegments
            : null,
      };
      updateProgress(lessonId, videoData);
    },
    [updateProgress]
  );

  /**
   * Updates document progress data while preserving local state
   */
  const updateDocumentProgress = useCallback(
    ({
      courseId,
      lessonId,
      apiProgress,
      localProgress,
    }: {
      courseId: string;
      lessonId: string;
      apiProgress: { isCompleted: boolean; progressPercentage: number };
      localProgress: ProgressData | undefined;
    }) => {
      const documentData: Partial<DocumentProgressData> = {
        courseId,
        contentType: ContentType.DOCUMENT,
        isCompleted: apiProgress.isCompleted,
        progressPercentage: apiProgress.progressPercentage,
        timeSpentMs: localProgress?.timeSpentMs || 0,
      };
      updateProgress(lessonId, documentData);
    },
    [updateProgress]
  );

  // Process lessons from the transformed structure
  const processLessons = useCallback(
    (
      lessons: Array<{
        id: string;
        progress?: { isCompleted: boolean; progressPercentage: number };
        contentType: ContentType;
        durationSeconds?: number | null;
      }>
      // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    ) => {
      if (!lessons.length) return 0;

      let updateCount = 0;

      for (const lesson of lessons) {
        const {
          id: lessonId,
          progress: apiProgressFromServer,
          contentType,
        } = lesson;
        const localProgress = getProgress(lessonId);

        if (!apiProgressFromServer) {
          if (localProgress) {
            const isRecentGeneralUpdate =
              Date.now() - localProgress.lastUpdated <
              OPTIMISTIC_UPDATE_THRESHOLD_MS;

            // If local progress is not recent, AND it shows some completion or progress,
            // it's considered stale compared to the server's lack of progress. Reset it.
            if (
              !isRecentGeneralUpdate &&
              (localProgress.isCompleted ||
                localProgress.progressPercentage > 0)
            ) {
              const defaultProgress = {
                isCompleted: false,
                progressPercentage: 0,
              };

              const updatePayload = {
                courseId,
                lessonId,
                apiProgress: defaultProgress,
                localProgress,
                ...(contentType === ContentType.VIDEO && {
                  durationSeconds: lesson.durationSeconds || undefined,
                }),
              };

              if (contentType === ContentType.VIDEO) {
                updateVideoProgress(updatePayload);
              } else {
                updateDocumentProgress(updatePayload);
              }
              updateCount++;
            }
            // If local progress is recent, or if it's old but already 0/not_completed, do nothing.
            // Recent optimistic updates are trusted. Old, already-zeroed progress doesn't need resetting.
          }
          // If no localProgress and no apiProgressFromServer, nothing to do.
          continue;
        }

        // If we have apiProgressFromServer, prepare the final version to sync with
        const finalApiProgressToSync = { ...apiProgressFromServer };

        if (
          localProgress?.isCompleted && // Local says completed
          !apiProgressFromServer.isCompleted && // Server says NOT completed
          Date.now() - localProgress.lastUpdated <
            RECENT_COMPLETION_THRESHOLD_MS // Local completion is very recent
        ) {
          // Temporarily trust the recent local completion for this sync
          finalApiProgressToSync.isCompleted = true;
          // Ensure percentage is 100 if we're overriding completion to true
          finalApiProgressToSync.progressPercentage = Math.max(
            100,
            finalApiProgressToSync.progressPercentage
          );
        } else if (
          apiProgressFromServer.isCompleted &&
          apiProgressFromServer.progressPercentage < 100
        ) {
          // If server says completed, ensure its percentage is 100 for consistency
          finalApiProgressToSync.progressPercentage = 100;
        }

        // Skip if no change needed based on the potentially adjusted finalApiProgressToSync
        if (
          localProgress &&
          localProgress.isCompleted === finalApiProgressToSync.isCompleted &&
          localProgress.progressPercentage ===
            finalApiProgressToSync.progressPercentage
        ) {
          continue;
        }

        const updatePayload = {
          courseId,
          lessonId,
          apiProgress: finalApiProgressToSync, // Use the potentially adjusted progress
          localProgress,
          ...(contentType === ContentType.VIDEO && {
            durationSeconds: lesson.durationSeconds || undefined,
          }),
        };

        if (contentType === ContentType.VIDEO) {
          updateVideoProgress(updatePayload);
        } else {
          updateDocumentProgress(updatePayload);
        }

        updateCount++;
      }

      return updateCount;
    },
    [courseId, getProgress, updateVideoProgress, updateDocumentProgress]
  );

  useEffect(() => {
    if (!isEnrolled || !transformedStructure || !courseId) return;

    // Create a fingerprint of the current progress state
    const structureFingerprint = JSON.stringify(
      transformedStructure.flattenedLessons.map((lesson) => ({
        id: lesson.id,
        progress: lesson.progress?.progressPercentage || 0,
        completed: lesson.progress?.isCompleted || false,
      }))
    );

    // Skip if we've already processed this exact state
    if (processedStructureRef.current === structureFingerprint) return;

    // Process all lessons in the transformed structure
    const updatedCount = processLessons(
      transformedStructure.flattenedLessons.map((lesson) => ({
        id: lesson.id,
        progress: lesson.progress,
        contentType: lesson.contentType,
        durationSeconds: lesson.durationSeconds,
      }))
    );

    // Update the fingerprint if we made changes or it's the first run
    if (updatedCount > 0 || processedStructureRef.current === null) {
      processedStructureRef.current = structureFingerprint;
    }
  }, [transformedStructure, courseId, isEnrolled, processLessons]);
}
