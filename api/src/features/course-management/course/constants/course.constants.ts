/**
 * Include relation options
 */
export const INCLUDE_OPTIONS = {
  BASIC_SELECT: {
    id: true,
    title: true,
    slug: true,
    subtitle: true,
    price: true,
    salePrice: true,
    language: false,
    status: true,
    level: true,
    publishedAt: true,
    enrollmentCount: true,
    averageRating: true,
    reviewCount: true,
    category: {
      select: {
        id: true,
        name: true,
      },
    },
    instructors: {
      select: {
        role: true,
        instructor: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    },
    thumbnail: {
      select: {
        id: true,
        objectKey: true,
      },
    },
  },
} as const;

/**
 * Log message templates
 */
export const LOG_MESSAGES = {
  BUILDING_WHERE_CONDITIONS: 'Building where conditions for course query',
} as const;

/**
 * Error message templates
 */
export const ERROR_MESSAGES = {
  COURSE_SLUG_NOT_FOUND: "Course with slug '%s' not found",
} as const;
