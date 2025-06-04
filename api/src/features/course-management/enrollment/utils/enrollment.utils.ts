/**
 * Calculate the progress percentage based on completed lessons
 * @param totalLessons Total number of lessons in the course
 * @param completedLessonIds Array of completed lesson IDs
 * @returns Progress percentage (0-100)
 */
export const calculateProgressPercentage = (
  totalLessons: number,
  completedLessonIds: string[],
): number => {
  if (totalLessons === 0) {
    return 0;
  }

  const uniqueCompletedLessons = new Set(completedLessonIds).size;
  const percentage = (uniqueCompletedLessons / totalLessons) * 100;

  // Round to 2 decimal places and ensure it's between 0-100
  return Math.min(100, Math.max(0, Math.round(percentage * 100) / 100));
};

/**
 * Determine if a user has completed a course based on lesson progress
 * @param lessons All lessons in the course
 * @param completedLessonIds Array of completed lesson IDs
 * @returns Boolean indicating if course is completed
 */
export const isCourseCompleted = (
  lessons: Array<{ id: string }>,
  completedLessonIds: string[],
): boolean => {
  if (lessons.length === 0) {
    return false;
  }

  const completedLessonsSet = new Set(completedLessonIds);
  return lessons.every((lesson) => completedLessonsSet.has(lesson.id));
};

/**
 * Calculate the total duration of a course in seconds
 * @param lessons Array of lessons with durationSeconds
 * @returns Total duration in seconds
 */
export const calculateTotalCourseDuration = (
  lessons: Array<{ durationSeconds?: number | null }>,
): number => {
  return lessons.reduce((total, lesson) => {
    return total + (lesson.durationSeconds || 0);
  }, 0);
};
