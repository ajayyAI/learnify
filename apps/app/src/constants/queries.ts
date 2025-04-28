/**
 * Query keys for course-related queries
 * Using a structured approach with functions to ensure proper key composition
 */
export const COURSE_KEYS = {
  all: ['courses'] as const,
  lists: () => [...COURSE_KEYS.all, 'list'] as const,
  list: (filters: Record<string, unknown>) =>
    [...COURSE_KEYS.lists(), { filters }] as const,
  details: () => [...COURSE_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...COURSE_KEYS.details(), id] as const,
  bySlug: () => [...COURSE_KEYS.all, 'slug'] as const,
  bySlugDetail: (slug: string) => [...COURSE_KEYS.bySlug(), slug] as const,
  admin: {
    all: ['admin', 'courses'] as const,
    lists: () => [...COURSE_KEYS.admin.all, 'list'] as const,
    list: (filters: Record<string, unknown>) =>
      [...COURSE_KEYS.admin.lists(), { filters }] as const,
    details: () => [...COURSE_KEYS.admin.all, 'detail'] as const,
    detail: (id: string) => [...COURSE_KEYS.admin.details(), id] as const,
  },
};

/**
 * Query keys for lesson-related queries
 */
export const LESSON_KEYS = {
  all: ['lessons'] as const,
  lists: () => [...LESSON_KEYS.all, 'list'] as const,
  list: (chapterId: string) => [...LESSON_KEYS.lists(), { chapterId }] as const,
  details: () => [...LESSON_KEYS.all, 'detail'] as const,
  detail: (
    lessonId: string | undefined,
    options?: { includeResources?: boolean; includeMedia?: boolean }
  ) => [...LESSON_KEYS.details(), lessonId, options] as const,
};

/**
 * Query keys for enrollment-related queries
 */
export const ENROLLMENT_KEYS = {
  all: ['enrollments'] as const,
  lists: () => [...ENROLLMENT_KEYS.all, 'list'] as const,
  list: (filters: Record<string, unknown>) =>
    [...ENROLLMENT_KEYS.lists(), { filters }] as const,
  details: () => [...ENROLLMENT_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...ENROLLMENT_KEYS.details(), id] as const,
  progress: (courseId: string, userId: string) =>
    [...ENROLLMENT_KEYS.all, 'progress', courseId, userId] as const,
};
