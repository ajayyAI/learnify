'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS } from './progress-tracking/constants';

interface CelebratedCoursesState {
  /**
   * Record of courseIds that have been celebrated
   */
  celebratedCourses: Record<string, boolean>;

  /**
   * Mark a course as celebrated
   */
  markCourseAsCelebrated: (courseId: string) => void;

  /**
   * Check if a course has been celebrated
   */
  hasCelebrated: (courseId: string) => boolean;
}

/**
 * Store for tracking which courses have had completion celebrations
 * This prevents showing the celebration multiple times for the same course
 */
export const useCelebratedCoursesStore = create<CelebratedCoursesState>()(
  persist(
    (set, get) => ({
      celebratedCourses: {},

      markCourseAsCelebrated: (courseId: string) => {
        set((state) => ({
          celebratedCourses: {
            ...state.celebratedCourses,
            [courseId]: true,
          },
        }));
      },

      hasCelebrated: (courseId: string) => {
        return !!get().celebratedCourses[courseId];
      },
    }),
    {
      name: STORAGE_KEYS.CELEBRATED_COURSES,
    }
  )
);
