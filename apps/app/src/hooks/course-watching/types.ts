import type {
  CourseStructure,
  LessonDetails,
  UserProgress,
} from '@learnify/types/dist/course/watching';

/**
 * Type for the context used in optimistic updates
 */
export interface ProgressMutationContext {
  previousLesson?: LessonDetails;
  previousStructure?: CourseStructure;
  previousProgress?: UserProgress;
}

/**
 * Type for lesson summary with chapter information
 */
export interface EnhancedLessonSummary {
  id: string;
  title: string;
  chapterId: string;
  chapterTitle: string;
  progress?: {
    isCompleted: boolean;
  };
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  [key: string]: any; // For other properties from the original lesson
}
