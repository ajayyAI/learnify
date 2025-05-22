'use client';

import { ContentType } from '@learnify/types';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS } from './constants';
import type {
  BaseProgressData,
  CourseProgressSummary,
  DocumentProgressData,
  ProgressData,
  VideoProgressData,
} from './types';

/**
 * Progress store state interface
 */
interface ProgressStoreState {
  readonly progressData: Record<string, ProgressData>;
  readonly updateProgress: (
    lessonId: string,
    data: Partial<ProgressData>
  ) => void;
  readonly markLessonComplete: (lessonId: string) => void;
  readonly getProgress: (lessonId: string) => ProgressData | undefined;
  readonly getCourseProgress: (courseId: string) => CourseProgressSummary;
  readonly clearProgress: (lessonId: string) => void;
  readonly clearCourseProgress: (courseId: string) => void;
}

/**
 * Creates progress data based on content type
 */
function createProgressData(
  lessonId: string,
  currentData: ProgressData | undefined,
  newData: Partial<ProgressData>,
  contentType: ContentType,
  timestamp: number
): ProgressData {
  // Create base progress data
  const baseData: BaseProgressData = {
    lessonId,
    courseId: newData.courseId || currentData?.courseId || '',
    contentType,
    isCompleted: newData.isCompleted ?? currentData?.isCompleted ?? false,
    progressPercentage:
      newData.progressPercentage ?? currentData?.progressPercentage ?? 0,
    timeSpentMs: newData.timeSpentMs ?? currentData?.timeSpentMs ?? 0,
    lastUpdated: timestamp,
  };

  // Create content type specific data
  if (contentType === ContentType.VIDEO) {
    return {
      ...baseData,
      contentType: ContentType.VIDEO,
      lastPosition:
        (newData as Partial<VideoProgressData>)?.lastPosition ??
        (currentData as VideoProgressData)?.lastPosition ??
        0,
      duration:
        (newData as Partial<VideoProgressData>)?.duration ??
        (currentData as VideoProgressData)?.duration ??
        0,
      watchedSegments:
        (newData as Partial<VideoProgressData>)?.watchedSegments ??
        (currentData as VideoProgressData)?.watchedSegments ??
        null,
    } as VideoProgressData;
  }

  // Default to document type
  return {
    ...baseData,
    contentType: ContentType.DOCUMENT,
  } as DocumentProgressData;
}

/**
 * Zustand store for progress tracking with localStorage persistence
 */
export const useProgressStore = create<ProgressStoreState>()(
  persist(
    (set, get) => ({
      // Initial state
      progressData: {},

      // Update progress for a specific lesson
      updateProgress: (lessonId: string, data: Partial<ProgressData>) => {
        set((state) => {
          const currentData = state.progressData[lessonId];

          // If no current data, we need the contentType to create the right type
          if (!currentData && !('contentType' in data)) {
            return state;
          }

          const contentType = (data.contentType ||
            currentData?.contentType) as ContentType;
          const timestamp = Date.now();

          // Create the appropriate progress data based on content type
          const newData = createProgressData(
            lessonId,
            currentData,
            data,
            contentType,
            timestamp
          );

          return {
            progressData: {
              ...state.progressData,
              [lessonId]: newData,
            },
          };
        });
      },

      // Mark a lesson as complete
      markLessonComplete: (lessonId: string) => {
        set((state) => {
          const currentData = state.progressData[lessonId];

          if (!currentData) {
            return state;
          }

          return {
            progressData: {
              ...state.progressData,
              [lessonId]: {
                ...currentData,
                isCompleted: true,
                progressPercentage: 100,
                lastUpdated: Date.now(),
              },
            },
          };
        });
      },

      // Get progress for a specific lesson
      getProgress: (lessonId: string) => {
        return get().progressData[lessonId];
      },

      // Get aggregated progress for a course
      getCourseProgress: (courseId: string) => {
        const progressData = get().progressData;
        const courseLessons = Object.values(progressData).filter(
          (data) => data.courseId === courseId
        );

        const totalLessons = courseLessons.length;
        const completedLessons = courseLessons.filter(
          (data) => data.isCompleted
        ).length;

        return {
          completedLessons,
          totalLessons,
          progressPercentage:
            totalLessons > 0
              ? Math.round((completedLessons / totalLessons) * 100)
              : 0,
        };
      },

      // Clear progress for a specific lesson
      clearProgress: (lessonId: string) => {
        set((state) => {
          const { [lessonId]: _, ...rest } = state.progressData;
          return { progressData: rest };
        });
      },

      // Clear all progress for a course
      clearCourseProgress: (courseId: string) => {
        set((state) => {
          const newProgressData = { ...state.progressData };

          Object.keys(newProgressData).forEach((lessonId) => {
            if (newProgressData[lessonId].courseId === courseId) {
              delete newProgressData[lessonId];
            }
          });

          return { progressData: newProgressData };
        });
      },
    }),
    {
      name: STORAGE_KEYS.PROGRESS_DATA,
    }
  )
);
