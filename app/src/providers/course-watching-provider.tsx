'use client';

import { useCourseWatching } from '@/hooks/course-watching';
import { createContext, useContext } from 'react';
import type React from 'react';

type CourseWatchingReturnType = ReturnType<typeof useCourseWatching>;

export const CourseWatchingContext =
  createContext<CourseWatchingReturnType | null>(null);

export function CourseWatchingProvider({
  slug,
  initialLectureId,
  children,
}: { slug: string; initialLectureId?: string; children: React.ReactNode }) {
  const value = useCourseWatching(slug, initialLectureId);
  return (
    <CourseWatchingContext.Provider value={value}>
      {children}
    </CourseWatchingContext.Provider>
  );
}

export const useCourseWatchingCtx = () => {
  const ctx = useContext(CourseWatchingContext);
  if (!ctx) throw new Error('Must be inside CourseWatchingProvider');
  return ctx;
};
