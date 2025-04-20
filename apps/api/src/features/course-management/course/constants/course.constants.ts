/**
 * Validation threshold constants
 */
export const VALIDATION_THRESHOLDS = {
  MIN_TITLE_LENGTH: 3,
  MAX_TITLE_LENGTH: 100,
  MIN_SUBTITLE_LENGTH: 10,
  MAX_SUBTITLE_LENGTH: 200,
  MIN_DESCRIPTION_LENGTH: 50,
  MIN_OBJECTIVE_LENGTH: 3,
  MIN_LEARNING_OBJECTIVES: 3,
  MIN_PRICE: 1,
  MIN_CHAPTERS: 2,
  MIN_LESSONS: 2,
  MIN_INSTRUCTOR_HEADLINE_LENGTH: 10,
  MIN_INSTRUCTOR_BIO_LENGTH: 50,
  MIN_DOCUMENT_CONTENT_LENGTH: 20,
} as const;

/**
 * Validation error message templates
 */
export const VALIDATION_ERRORS = {
  COURSE_NOT_FOUND: "Course not found",
  TITLE_REQUIRED: "Course must have a title",
  TITLE_TOO_SHORT: "Course title must be at least 3 characters long",
  TITLE_TOO_LONG: "Course title cannot exceed 100 characters",
  SUBTITLE_REQUIRED: "Course must have a subtitle",
  SUBTITLE_TOO_SHORT: "Course subtitle must be at least 10 characters long",
  SUBTITLE_TOO_LONG: "Course subtitle cannot exceed 200 characters",
  DESCRIPTION_REQUIRED: "Course must have a description",
  DESCRIPTION_TOO_SHORT:
    "Course description must be at least 50 characters long to adequately describe course content",
  CATEGORY_REQUIRED: "Course must have a category",
  CATEGORY_NOT_FOUND: "Category with ID '%s' does not exist",
  THUMBNAIL_REQUIRED: "Course must have a thumbnail image",
  THUMBNAIL_NOT_FOUND: "Course thumbnail asset does not exist",
  THUMBNAIL_NOT_READY:
    "Course thumbnail is not ready for use (still processing or failed)",
  PROMO_VIDEO_NOT_FOUND: "Course promo video asset does not exist",
  UNPUBLISH_WITH_ENROLLMENTS:
    "Cannot unpublish a course with %s active enrollments",
  UNPUBLISH_WITH_PAYMENTS: "Cannot unpublish a course with %s pending payments",
  ARCHIVE_WITH_ENROLLMENTS:
    "Cannot archive a course with %s active enrollments",
  ARCHIVE_WITH_PAYMENTS: "Cannot archive a course with %s pending payments",
  PROMO_VIDEO_NOT_READY:
    "Course promo video is not ready for use (still processing or failed)",
  LEVEL_REQUIRED: "Course must have a difficulty level specified",
  INVALID_LEVEL: "Invalid course level specified",
  LANGUAGE_REQUIRED: "Course must have a language specified",
  LEARNING_OBJECTIVES_REQUIRED:
    "Course must have at least one learning objective",
  LEARNING_OBJECTIVE_TOO_SHORT:
    "Learning objective #%s must be at least 10 characters long",
  NOT_ENOUGH_LEARNING_OBJECTIVES:
    "Course should have at least 3 learning objectives for a comprehensive learning experience",
  PRICE_TOO_LOW: "Paid courses must have a price of at least ₹1.00",
  SALE_PRICE_MUST_BE_POSITIVE: "Sale price must be greater than zero",
  SALE_PRICE_MUST_BE_LESS_THAN_PRICE:
    "Sale price must be less than the regular price",
  SALE_END_DATE_MUST_BE_FUTURE: "Sale price end date must be in the future",
  SALE_END_DATE_REQUIRED:
    "Courses with sale prices must have a sale end date specified",
  CHAPTERS_REQUIRED: "Course must have at least one chapter",
  NOT_ENOUGH_CHAPTERS:
    "Course should have at least 2 chapters for a well-structured learning experience",
  CHAPTER_TITLE_REQUIRED: "Chapter #%s must have a title",
  CHAPTER_DISPLAY_ORDER_ISSUE:
    "Chapter display order issue detected: Chapter #%s has an invalid display order value",
  CHAPTER_MUST_HAVE_LESSONS: 'Chapter "%s" (%s) must have at least one lesson',
  LESSON_TITLE_REQUIRED: 'Lesson #%s in Chapter "%s" must have a title',
  LESSON_DISPLAY_ORDER_ISSUE:
    'Lesson display order issue detected: Lesson #%s in Chapter "%s" has an invalid display order value',
  VIDEO_LESSON_NEEDS_MEDIA:
    'Video lesson "%s" in Chapter "%s" must have a media asset',
  MEDIA_ASSET_NOT_FOUND: 'Media asset ID %s for lesson "%s" does not exist',
  MEDIA_ASSET_NOT_READY:
    'Media asset for lesson "%s" is not ready for use (still processing or failed)',
  NOT_ENOUGH_LESSONS:
    "Course should have at least 5 lessons for a comprehensive learning experience",
  CANNOT_CHANGE_PRICE_WITH_ENROLLMENTS:
    "Cannot change course price while there are active enrollments",
  NO_INSTRUCTORS: "Course must have at least one instructor",
  NO_LEAD_INSTRUCTOR: "Course must have a lead instructor",
  INSTRUCTOR_MISSING_HEADLINE: "Instructor '%s' must have a headline",
  INSTRUCTOR_HEADLINE_TOO_SHORT: "Instructor '%s' headline is too short",
  INSTRUCTOR_MISSING_BIO: "Instructor '%s' must have a bio",
  INSTRUCTOR_BIO_TOO_SHORT: "Instructor '%s' bio is too short",
  DOCUMENT_CONTENT_EMPTY:
    "Document content for lesson '%s' in Chapter '%s' cannot be empty",
  DOCUMENT_CONTENT_TOO_SHORT:
    "Document content for lesson '%s' in Chapter '%s' is too short",
  INVALID_DOCUMENT_CONTENT: "Invalid document content for lesson '%s': %s",
} as const;

/**
 * Include relation options
 */
export const INCLUDE_OPTIONS = {
  BASIC: {
    category: {
      select: {
        id: true,
        name: true,
      },
    },
    instructors: {
      select: {
        courseId: true,
        instructorId: true,
        status: true,
        acceptedAt: true,
        isFeatured: true,
        displayOrder: true,
        instructor: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            headline: true,
            bio: true,
            socialLinks: true,
            website: true,
          },
        },
      },
    },
    thumbnail: {
      select: {
        id: true,
        objectKey: true,
        fileName: true,
        mimeType: true,
        altText: true,
      },
    },
  },
  DETAILED: {
    category: {
      select: {
        id: true,
        name: true,
      },
    },
    instructors: {
      select: {
        courseId: true,
        instructorId: true,
        status: true,
        acceptedAt: true,
        isFeatured: true,
        displayOrder: true,
        instructor: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            headline: true,
            bio: true,
            socialLinks: true,
            website: true,
          },
        },
      },
    },
    thumbnail: {
      select: {
        id: true,
        objectKey: true,
        fileName: true,
        mimeType: true,
        altText: true,
      },
    },
    promoVideo: {
      select: {
        id: true,
        fileName: true,
        mimeType: true,
        duration: true,
        status: true,
        type: true,
        createdAt: true,
        muxPlaybackId: true,
      },
    },
    chapters: {
      orderBy: { displayOrder: "asc" },
      select: {
        id: true,
        title: true,
        displayOrder: true,
        description: true,
        lessons: {
          orderBy: { displayOrder: "asc" },
          select: {
            id: true,
            title: true,
            displayOrder: true,
            status: true,
            description: true,
            mediaAsset: {
              select: {
                id: true,
                fileName: true,
                type: true,
                status: true,
                muxPlaybackId: true,
              },
            },
          },
        },
      },
    },
  },
  VALIDATION: {
    chapters: {
      orderBy: { displayOrder: "asc" },
      select: {
        id: true,
        title: true,
        displayOrder: true,
        description: true,
        lessons: {
          orderBy: { displayOrder: "asc" },
          select: {
            id: true,
            title: true,
            displayOrder: true,
            status: true,
            description: true,
            mediaAsset: {
              select: {
                id: true,
                fileName: true,
                type: true,
                status: true,
                muxPlaybackId: true,
              },
            },
          },
        },
      },
    },
    thumbnail: {
      select: {
        id: true,
        objectKey: true,
        fileName: true,
        mimeType: true,
        altText: true,
      },
    },
    promoVideo: {
      select: {
        id: true,
        muxPlaybackId: true,
        fileName: true,
        mimeType: true,
        duration: true,
      },
    },
    category: {
      select: {
        id: true,
        name: true,
      },
    },
    instructors: {
      select: {
        courseId: true,
        instructorId: true,
        isFeatured: true,
        displayOrder: true,
        instructor: true,
      },
    },
  },
} as const;

/**
 * Log message templates
 */
export const LOG_MESSAGES = {
  CREATE_COURSE: "Creating course with title: %s",
  PUBLISH_ATTEMPT: "Attempting to publish course with ID: %s",
  PUBLISH_SUCCESS: "Successfully published course %s with %d lessons",
  UNPUBLISH_ATTEMPT: "Attempting to unpublish course with ID: %s",
  UNPUBLISH_SUCCESS: "Successfully unpublished course %s",
  ARCHIVE_ATTEMPT: "Attempting to archive course with ID: %s",
  ARCHIVE_SUCCESS: "Successfully archived course %s",
  UNARCHIVE_ATTEMPT: "Attempting to restore archived course with ID: %s",
  UNARCHIVE_SUCCESS:
    "Successfully restored course %s from archived state to draft",
  COURSE_NOT_FOUND: "Course with ID '%s' not found",
  VALIDATING_COURSE_PUBLISH: "Validating course %s for publishing",
  VALIDATING_COURSE_UPDATE: "Validating update for course %s",
  VALIDATING_COURSE_UNPUBLISH: "Validating course %s for unpublishing",
  VALIDATING_COURSE_ARCHIVE: "Validating course %s for archiving",
  CALCULATING_COURSE_METRICS: "Calculating metrics for course %s",
  CHECKING_COURSE_DEPENDENCIES: "Checking dependencies for course %s",
  BUILDING_WHERE_CONDITIONS: "Building where conditions for course query",
  BUILDING_INCLUDE_OPTIONS: "Building include options for course query",
  GENERATING_SLUG: "Generating slug for course title: %s",
  CHECKING_SLUG_AVAILABILITY: "Checking availability for slug: %s",
} as const;

/**
 * Error message templates
 */
export const ERROR_MESSAGES = {
  CATEGORY_NOT_FOUND: "Category with ID '%s' not found",
  COURSE_NOT_FOUND: "Course with ID '%s' not found",
  COURSE_SLUG_NOT_FOUND: "Course with slug '%s' not found",
  USER_NOT_FOUND: "User with ID '%s' not found",
  ALREADY_PUBLISHED: "Course is already published",
  ALREADY_DRAFT: "Course is already in DRAFT status",
  ALREADY_ARCHIVED: "Course is already archived",
  ARCHIVE_WITH_ENROLLED: "Cannot archive course due to active dependencies",
  UNPUBLISH_WITH_ENROLLED: "Cannot unpublish a course with active dependencies",
  PUBLISH_ARCHIVED:
    "Cannot publish archived course. Restore it to draft status first.",
  UNPUBLISH_ARCHIVED:
    "Course is already archived. Cannot unpublish an archived course.",
  NON_ARCHIVED_RESTORE: "Only archived courses can be restored.",
  DELETE_WITH_ENROLLMENTS:
    "Cannot delete a course that has enrollments. Use soft delete instead.",
  INVALID_UPDATE: "Invalid course update data",
  FAILED_PUBLISH: "Failed to publish course: %s",
  MISSING_REQUIREMENTS:
    "Course cannot be published due to missing or invalid requirements",
} as const;
