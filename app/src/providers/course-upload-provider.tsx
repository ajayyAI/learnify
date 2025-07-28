'use client';

import type { Upload, UploadQueue } from '@/hooks/upload/use-course-upload';
import { useCourseUpload } from '@/hooks/upload/use-course-upload';
import { type ReactNode, createContext, useContext } from 'react';

interface CourseUploadContextValue {
  // Actions
  queueVideoUpload: (
    lessonId: string,
    lessonTitle: string,
    file: File,
    onComplete?: (upload: Upload) => void
  ) => string;
  queueResourceUpload: (
    lessonId: string,
    lessonTitle: string,
    file: File,
    title: string,
    onComplete?: (upload: Upload) => void
  ) => string;
  cancelUpload: (uploadId: string) => void;
  cleanup: () => void;

  // State
  getQueueState: () => UploadQueue;
  getLessonUploads: (lessonId: string) => Upload[];
  getUpload: (uploadId: string) => Upload | null;
  uploads: Upload[];
  refreshTrigger: number;
}

const CourseUploadContext = createContext<CourseUploadContextValue | null>(
  null
);

interface CourseUploadProviderProps {
  children: ReactNode;
}

export function CourseUploadProvider({ children }: CourseUploadProviderProps) {
  const uploadManager = useCourseUpload();

  return (
    <CourseUploadContext.Provider value={uploadManager}>
      {children}
    </CourseUploadContext.Provider>
  );
}

export function useCourseUploadContext(): CourseUploadContextValue {
  const context = useContext(CourseUploadContext);
  if (!context) {
    throw new Error(
      'useCourseUploadContext must be used within CourseUploadProvider'
    );
  }
  return context;
}
