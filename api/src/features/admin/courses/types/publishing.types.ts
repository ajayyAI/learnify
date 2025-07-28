import { ValidationResult } from '@/core/types';

/**
 * Course-specific validation result with lesson validation details
 */
export interface CourseValidationResult extends ValidationResult {
  lessonValidations?: LessonValidationSummary[];
}

/**
 * Summary of lesson validation within course context
 */
export interface LessonValidationSummary {
  lessonId: string;
  lessonTitle: string;
  chapterTitle: string;
  validation: ValidationResult;
}

/**
 * Lesson content structure for document lessons
 */
export interface LessonDocumentContent {
  body: string;
  summary?: string;
  readingTime?: number;
}
