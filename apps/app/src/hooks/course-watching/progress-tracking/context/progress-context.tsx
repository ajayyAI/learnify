'use client';

import { ContentType } from '@learnify/types';
import type { LessonSummary } from '@learnify/types/dist/course/watching';
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useMemo,
} from 'react';
import { useProgressCore } from '../hooks/use-progress-core';

/**
 * Navigation properties for lecture navigation
 */
export interface NavigationProps {
  readonly onPrevious: () => void;
  readonly onNext: () => void;
  readonly disablePrevious: boolean;
  readonly disableNext: boolean;
  readonly prevLessonData?: LessonSummary;
  readonly nextLessonData?: LessonSummary;
}

/**
 * Fullscreen properties for lecture fullscreen control
 */
export interface FullscreenProps {
  readonly isFullscreen: boolean;
  readonly onFullscreenChange: (isFullscreen: boolean) => void;
}

/**
 * Progress context value interface
 */
export interface ProgressContextValue {
  // Content metadata
  readonly courseId: string;
  readonly lessonId: string;
  readonly contentType: ContentType;
  readonly isEnrolled: boolean;

  // Navigation
  readonly navigation: NavigationProps;

  // Fullscreen
  readonly fullscreen: FullscreenProps;

  // Progress management
  /**
   * Toggle completion status for a lesson
   */
  readonly toggleCompletion: (lessonId: string, isCompleted: boolean) => void;

  /**
   * Mark a lesson as complete
   */
  readonly markComplete: (lessonId: string, contentType: ContentType) => void;

  /**
   * Mark a lesson as incomplete
   */
  readonly markIncomplete: (lessonId: string, contentType: ContentType) => void;

  /**
   * Update progress for a lesson
   */
  readonly updateProgress: (
    lessonId: string,
    contentType: ContentType,
    progressPercentage: number
  ) => void;

  /**
   * Get the progress core instance
   * For internal use by specialized hooks
   */
  readonly getProgressCore: () => ReturnType<typeof useProgressCore>;
}

/**
 * Default context value with no-op functions
 */
const defaultContextValue: ProgressContextValue = {
  // Content metadata defaults
  courseId: '',
  lessonId: '',
  contentType: ContentType.DOCUMENT,
  isEnrolled: false,

  // Navigation defaults
  navigation: {
    // biome-ignore lint/suspicious/noEmptyBlockStatements: <explanation>
    onPrevious: () => {},
    // biome-ignore lint/suspicious/noEmptyBlockStatements: <explanation>
    onNext: () => {},
    disablePrevious: true,
    disableNext: true,
  },

  // Fullscreen defaults
  fullscreen: {
    isFullscreen: false,
    // biome-ignore lint/suspicious/noEmptyBlockStatements: <explanation>
    onFullscreenChange: () => {},
  },

  // Progress management defaults
  // biome-ignore lint/suspicious/noEmptyBlockStatements: <explanation>
  toggleCompletion: () => {},
  // biome-ignore lint/suspicious/noEmptyBlockStatements: <explanation>
  markComplete: () => {},
  // biome-ignore lint/suspicious/noEmptyBlockStatements: <explanation>
  markIncomplete: () => {},
  // biome-ignore lint/suspicious/noEmptyBlockStatements: <explanation>
  updateProgress: () => {},
  getProgressCore: () =>
    useProgressCore({ syncEnabled: false, isEnrolled: false }),
};

/**
 * React context for progress state
 */
export const ProgressContext =
  createContext<ProgressContextValue>(defaultContextValue);

/**
 * Helper function to find a lesson in the course structure
 */
function findLessonInStructure(
  structure:
    | {
        chapters?: Array<{
          lessons: Array<{ id: string; contentType?: ContentType }>;
        }>;
      }
    | null
    | undefined,
  lessonId: string
) {
  if (!structure?.chapters) return null;

  for (const chapter of structure.chapters) {
    const lesson = chapter.lessons.find((l) => l.id === lessonId);
    if (lesson) return lesson;
  }

  return null;
}

/**
 * Props for the ProgressProvider component
 */
export interface ProgressProviderProps {
  readonly children: ReactNode;
  readonly courseId: string;
  readonly lessonId: string;
  readonly contentType: ContentType;
  readonly isEnrolled: boolean;
  readonly navigation: NavigationProps;
  readonly fullscreen: FullscreenProps;
  readonly courseStructure?: {
    chapters?: Array<{
      lessons: Array<{
        id: string;
        contentType?: ContentType;
      }>;
    }>;
  } | null;
}

/**
 * Provider component for the ProgressContext
 */
export function ProgressProvider({
  children,
  courseId,
  lessonId,
  contentType,
  isEnrolled,
  navigation,
  fullscreen,
  courseStructure,
}: ProgressProviderProps) {
  // Create progress core
  const progressCore = useProgressCore({
    syncEnabled: isEnrolled,
    isEnrolled,
  });

  // Toggle completion status
  const toggleCompletion = useCallback(
    (targetLessonId: string, isCompleted: boolean) => {
      if (!isEnrolled) return;

      const lesson = findLessonInStructure(courseStructure, targetLessonId);
      if (!lesson) return;

      const lessonContentType = lesson.contentType || ContentType.DOCUMENT;

      if (isCompleted) {
        progressCore.markComplete(courseId, targetLessonId, lessonContentType);
      } else {
        progressCore.markIncomplete(
          courseId,
          targetLessonId,
          lessonContentType
        );
      }
    },
    [progressCore, courseId, courseStructure, isEnrolled]
  );

  // Mark lesson as complete
  const markComplete = useCallback(
    (targetLessonId: string, lessonContentType: ContentType) => {
      if (!isEnrolled) return;
      progressCore.markComplete(courseId, targetLessonId, lessonContentType);
    },
    [progressCore, courseId, isEnrolled]
  );

  // Mark lesson as incomplete
  const markIncomplete = useCallback(
    (targetLessonId: string, lessonContentType: ContentType) => {
      if (!isEnrolled) return;
      progressCore.markIncomplete(courseId, targetLessonId, lessonContentType);
    },
    [progressCore, courseId, isEnrolled]
  );

  // Update progress
  const updateProgress = useCallback(
    (
      targetLessonId: string,
      lessonContentType: ContentType,
      progressPercentage: number
    ) => {
      if (!isEnrolled) return;
      progressCore.updateProgress(courseId, targetLessonId, lessonContentType, {
        progressPercentage,
      });
    },
    [progressCore, courseId, isEnrolled]
  );

  // Get progress core (for internal use)
  const getProgressCore = useCallback(() => {
    return progressCore;
  }, [progressCore]);

  // Memoize the context value to prevent unnecessary re-renders
  const contextValue = useMemo(
    () => ({
      // Content metadata
      courseId,
      lessonId,
      contentType,
      isEnrolled,

      // Navigation
      navigation,

      // Fullscreen
      fullscreen,

      // Progress management
      toggleCompletion,
      markComplete,
      markIncomplete,
      updateProgress,
      getProgressCore,
    }),
    [
      // Content metadata
      courseId,
      lessonId,
      contentType,
      isEnrolled,

      // Navigation
      navigation,

      // Fullscreen
      fullscreen,

      // Progress management
      toggleCompletion,
      markComplete,
      markIncomplete,
      updateProgress,
      getProgressCore,
    ]
  );

  return (
    <ProgressContext.Provider value={contextValue}>
      {children}
    </ProgressContext.Provider>
  );
}

/**
 * Hook to use the progress context
 */
export function useProgress() {
  const context = useContext(ProgressContext);

  if (!context) {
    throw new Error('useProgress must be used within a ProgressProvider');
  }

  return context;
}

/**
 * Hook to use only the lecture-related parts of the context
 * For backward compatibility with existing components
 */
export function useLectureContext() {
  const {
    courseId,
    lessonId,
    contentType,
    isEnrolled,
    navigation,
    fullscreen,
  } = useProgress();

  return {
    courseId,
    lessonId,
    contentType,
    isEnrolled,
    navigation,
    fullscreen,
  };
}

/**
 * Hook to use only the progress-related parts of the context
 * For backward compatibility with existing components
 */
export function useCourseProgress() {
  const {
    toggleCompletion,
    markComplete,
    markIncomplete,
    updateProgress,
    getProgressCore,
  } = useProgress();

  return {
    toggleCompletion,
    markComplete,
    markIncomplete,
    updateProgress,
    getProgressCore,
  };
}
