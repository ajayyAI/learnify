import type { WatchedSegmentsState } from '@/hooks/course-watching/progress-tracking/watched-segments';
import { ContentType } from '@learnify/types';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Progress data for a lesson
 */
export interface LessonProgress {
  /** Whether the lesson is completed */
  isCompleted: boolean;
  /** Last position in seconds (for videos) */
  lastPosition: number;
  /** Duration in seconds (for videos) */
  duration?: number;
  /** Progress percentage (0-100) */
  progressPercentage: number;
  /** Time spent in milliseconds */
  timeSpent: number;
  /** Watched seconds (actual video playback time) */
  watchedSeconds?: number;
  /** Last updated timestamp */
  lastUpdated: number;
  /** Watched segments state for industry-standard tracking */
  watchedSegments?: WatchedSegmentsState | null;
}

/**
 * Progress store state
 */
interface ProgressState {
  /** Map of lesson ID to progress data */
  progress: Record<string, LessonProgress>;
  /** Update progress for a lesson */
  updateProgress: (
    lessonId: string,
    data: Partial<LessonProgress>,
    contentType?: ContentType
  ) => void;
  /** Get progress for a lesson */
  getProgress: (lessonId: string) => LessonProgress | undefined;
  /** Mark a lesson as completed */
  markComplete: (lessonId: string) => void;
  /** Reset progress for a lesson */
  resetProgress: (lessonId: string) => void;
  /** Clear all progress data */
  clearAll: () => void;
}

/**
 * Default progress data
 */
const DEFAULT_PROGRESS: LessonProgress = {
  isCompleted: false,
  lastPosition: 0,
  progressPercentage: 0,
  timeSpent: 0,
  watchedSeconds: 0,
  lastUpdated: Date.now(),
  watchedSegments: null,
};

/**
 * Create progress store with persistence
 */
export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      progress: {},

      updateProgress: (lessonId, data, contentType) => {
        set((state) => {
          const currentProgress = state.progress[lessonId] || {
            ...DEFAULT_PROGRESS,
          };

          // For video content, calculate progress percentage if not provided
          if (
            contentType === ContentType.VIDEO &&
            data.lastPosition !== undefined &&
            data.duration !== undefined &&
            data.progressPercentage === undefined
          ) {
            data.progressPercentage = Math.min(
              Math.round((data.lastPosition / data.duration) * 100),
              100
            );
          }

          return {
            progress: {
              ...state.progress,
              [lessonId]: {
                ...currentProgress,
                ...data,
                lastUpdated: Date.now(),
              },
            },
          };
        });
      },

      getProgress: (lessonId) => {
        return get().progress[lessonId];
      },

      markComplete: (lessonId) => {
        set((state) => {
          const currentProgress = state.progress[lessonId] || {
            ...DEFAULT_PROGRESS,
          };

          return {
            progress: {
              ...state.progress,
              [lessonId]: {
                ...currentProgress,
                isCompleted: true,
                progressPercentage: 100,
                lastUpdated: Date.now(),
              },
            },
          };
        });
      },

      resetProgress: (lessonId) => {
        set((state) => {
          const { [lessonId]: _, ...rest } = state.progress;

          return {
            progress: rest,
          };
        });
      },

      clearAll: () => {
        set({ progress: {} });
      },
    }),
    {
      name: 'learnify-progress-storage',
      partialize: (state) => ({ progress: state.progress }),
    }
  )
);
