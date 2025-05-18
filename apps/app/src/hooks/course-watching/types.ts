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
