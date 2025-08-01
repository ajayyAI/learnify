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
 * Query keys for enrollment status queries
 * Using a structured approach with functions to ensure proper key composition
 */
export const ENROLLMENT_STATUS_KEYS = {
  all: ['courseEnrollmentStatus'] as const,
  detail: (courseId: string) =>
    [...ENROLLMENT_STATUS_KEYS.all, courseId] as const,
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

/**
 * Query keys for course watching functionality
 * Structured to optimize caching and invalidation strategies
 */
export const COURSE_WATCHING_KEYS = {
  all: ['course-watching'] as const,
  metadata: (slug: string) =>
    [...COURSE_WATCHING_KEYS.all, 'metadata', slug] as const,
  details: (slug: string) =>
    [...COURSE_WATCHING_KEYS.all, 'details', slug] as const,
  structure: (slug: string) =>
    [...COURSE_WATCHING_KEYS.all, 'structure', slug] as const,
  lesson: (lessonId: string) =>
    [...COURSE_WATCHING_KEYS.all, 'lesson', lessonId] as const,
  progress: (courseId: string) =>
    [...COURSE_WATCHING_KEYS.all, 'progress', courseId] as const,
  lessonProgress: (lessonId: string) =>
    [...COURSE_WATCHING_KEYS.all, 'lesson-progress', lessonId] as const,
  videoData: (lessonId: string) =>
    [...COURSE_WATCHING_KEYS.all, 'video-data', lessonId] as const,
  videoPreview: (lessonId: string) =>
    [...COURSE_WATCHING_KEYS.all, 'video-preview', lessonId] as const,
  lessonDetails: (lessonId: string) =>
    [...COURSE_WATCHING_KEYS.all, 'lesson-details', lessonId] as const,
};

/**
 * Query keys for profile-related queries
 */
export const PROFILE_KEYS = {
  all: () => ['profile'] as const,
  detail: () => [...PROFILE_KEYS.all(), 'detail'] as const,
  avatar: () => [...PROFILE_KEYS.all(), 'avatar'] as const,
};

/**
 * Query keys for certificate-related queries
 * Structured to optimize caching and invalidation strategies
 */
export const CERTIFICATE_KEYS = {
  all: ['certificates'] as const,
  lists: () => [...CERTIFICATE_KEYS.all, 'list'] as const,
  details: () => [...CERTIFICATE_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...CERTIFICATE_KEYS.details(), id] as const,
  publicView: (publicViewId: string) =>
    [...CERTIFICATE_KEYS.all, 'public', publicViewId] as const,
  verify: {
    all: () => [...CERTIFICATE_KEYS.all, 'verify'] as const,
    bySerial: (serialNumber: string) =>
      [...CERTIFICATE_KEYS.verify.all(), 'serial', serialNumber] as const,
    byPublicId: (publicViewId: string) =>
      [...CERTIFICATE_KEYS.verify.all(), 'public', publicViewId] as const,
  },
};

/**
 * Query keys for dashboard-related queries
 * Structured to optimize caching and invalidation strategies
 */
export const DASHBOARD_KEYS = {
  all: ['dashboard'] as const,
  analytics: () => [...DASHBOARD_KEYS.all, 'analytics'] as const,
  enrollmentChart: (months?: number) =>
    [...DASHBOARD_KEYS.all, 'enrollment-chart', { months }] as const,
  recentEnrollments: (limit?: number) =>
    [...DASHBOARD_KEYS.all, 'recent-enrollments', { limit }] as const,
  recentUsers: (limit?: number) =>
    [...DASHBOARD_KEYS.all, 'recent-users', { limit }] as const,
  users: {
    all: () => [...DASHBOARD_KEYS.all, 'users', 'all'] as const,
    list: (filters: Record<string, unknown>) =>
      [...DASHBOARD_KEYS.users.all(), { filters }] as const,
    detail: (id: string) =>
      [...DASHBOARD_KEYS.all, 'users', 'detail', id] as const,
  },
};

/**
 * Query keys for support-related queries
 * Structured to optimize caching and invalidation strategies
 */
export const SUPPORT_KEYS = {
  all: ['support'] as const,
  contact: {
    all: () => [...SUPPORT_KEYS.all, 'contact'] as const,
    lists: () => [...SUPPORT_KEYS.contact.all(), 'list'] as const,
    list: (filters: Record<string, unknown>) =>
      [...SUPPORT_KEYS.contact.lists(), { filters }] as const,
    detail: (id: string) => [...SUPPORT_KEYS.contact.all(), id] as const,
  },
  feedback: {
    all: () => [...SUPPORT_KEYS.all, 'feedback'] as const,
    lists: () => [...SUPPORT_KEYS.feedback.all(), 'list'] as const,
    list: (filters: Record<string, unknown>) =>
      [...SUPPORT_KEYS.feedback.lists(), { filters }] as const,
    detail: (id: string) => [...SUPPORT_KEYS.feedback.all(), id] as const,
  },
};

/**
 * Query keys for review-related queries
 * Structured to optimize caching and invalidation strategies
 */
export const REVIEW_KEYS = {
  all: ['reviews'] as const,
  lists: () => [...REVIEW_KEYS.all, 'list'] as const,
  list: (filters: Record<string, unknown>) =>
    [...REVIEW_KEYS.lists(), { filters }] as const,
  details: () => [...REVIEW_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...REVIEW_KEYS.details(), id] as const,
  course: {
    all: (courseId: string) =>
      [...REVIEW_KEYS.all, 'course', courseId] as const,
    list: (courseId: string, filters: Record<string, unknown>) =>
      [...REVIEW_KEYS.course.all(courseId), { filters }] as const,
  },
  user: {
    all: (userId: string) => [...REVIEW_KEYS.all, 'user', userId] as const,
    course: (userId: string, courseId: string) =>
      [...REVIEW_KEYS.user.all(userId), 'course', courseId] as const,
  },
  admin: {
    all: () => [...REVIEW_KEYS.all, 'admin'] as const,
    lists: () => [...REVIEW_KEYS.admin.all(), 'list'] as const,
    list: (filters: Record<string, unknown>) =>
      [...REVIEW_KEYS.admin.lists(), { filters }] as const,
    details: () => [...REVIEW_KEYS.admin.all(), 'detail'] as const,
    detail: (id: string) => [...REVIEW_KEYS.admin.details(), id] as const,
    stats: () => [...REVIEW_KEYS.admin.all(), 'stats'] as const,
  },
};
