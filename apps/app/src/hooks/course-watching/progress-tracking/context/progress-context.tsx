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
   * Update progress for a lesson
   */
  readonly updateProgress: (
    lessonId: string,
    contentType: ContentType,
    progressPercentage: number,
    lastPositionSeconds: number,
    durationSeconds: number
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
  updateProgress: () => {},
  getProgressCore: () => useProgressCore({ isEnrolled: false }),
};

/**
 * React context for progress state
 */
export const ProgressContext =
  createContext<ProgressContextValue>(defaultContextValue);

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
}: ProgressProviderProps) {
  // Create progress core
  const progressCore = useProgressCore({
    isEnrolled,
  });

  // Update progress
  const updateProgress = useCallback(
    (
      targetLessonId: string,
      lessonContentType: ContentType,
      progressPercentage: number,
      lastPositionSeconds: number,
      durationSeconds: number
    ) => {
      if (!isEnrolled) return;
      progressCore.updateProgress(courseId, targetLessonId, lessonContentType, {
        progressPercentage,
        lastPositionSeconds,
        durationSeconds,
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
  const { updateProgress, getProgressCore } = useProgress();

  return {
    updateProgress,
    getProgressCore,
  };
}
