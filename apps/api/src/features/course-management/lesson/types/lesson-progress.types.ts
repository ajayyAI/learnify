import { Enrollment, Lesson, LessonProgress } from "@prisma/client";

/**
 * Result of a lesson progress update operation
 */
export interface LessonProgressUpdateResult {
  /**
   * Previous state of the enrollment before update
   */
  previous: Enrollment;

  /**
   * Updated enrollment with new progress values
   */
  updated: Enrollment;

  /**
   * The affected lesson
   */
  lesson: Lesson;

  /**
   * The updated or created lesson progress record
   */
  lessonProgress: LessonProgress;
}
