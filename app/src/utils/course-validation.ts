import type { CourseFormData } from '@/hooks/course-form/schema';

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export interface ValidationWarning {
  field: string;
  message: string;
  code: string;
}

export interface ClientValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

interface InstructorData {
  status: string;
  instructor: {
    name: string;
    bio?: string | null;
    headline?: string | null;
    image?: string | null;
  };
}

/**
 * Validate basic course information
 */
function validateBasicInfo(formData: CourseFormData): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!formData.courseInfo.title?.trim()) {
    errors.push({
      field: 'title',
      message: 'Course title is required',
      code: 'TITLE_REQUIRED',
    });
  }

  if (!formData.courseInfo.subtitle?.trim()) {
    errors.push({
      field: 'subtitle',
      message: 'Course subtitle is required',
      code: 'SUBTITLE_REQUIRED',
    });
  }

  if (!formData.courseInfo.description?.trim()) {
    errors.push({
      field: 'description',
      message: 'Course description is required',
      code: 'DESCRIPTION_REQUIRED',
    });
  } else if (formData.courseInfo.description.length < 100) {
    errors.push({
      field: 'description',
      message: 'Course description must be at least 100 characters',
      code: 'DESCRIPTION_TOO_SHORT',
    });
  }

  if (!formData.courseInfo.category) {
    errors.push({
      field: 'category',
      message: 'Course category is required',
      code: 'CATEGORY_REQUIRED',
    });
  }

  if (!formData.courseInfo.level) {
    errors.push({
      field: 'level',
      message: 'Course level is required',
      code: 'LEVEL_REQUIRED',
    });
  }

  return errors;
}

/**
 * Validate learning objectives
 */
function validateLearningObjectives(
  formData: CourseFormData
): ValidationError[] {
  const errors: ValidationError[] = [];

  const validObjectives = formData.courseInfo.learningObjectives.filter(
    (obj) => obj.trim() !== ''
  );

  if (validObjectives.length < 3) {
    errors.push({
      field: 'learningObjectives',
      message: 'At least 3 learning objectives are required',
      code: 'LEARNING_OBJECTIVES_INSUFFICIENT',
    });
  }

  return errors;
}

/**
 * Validate instructors
 */
function validateInstructors(instructorData?: InstructorData[]): {
  errors: ValidationError[];
  warnings: ValidationWarning[];
} {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  const acceptedInstructors =
    instructorData?.filter((instructor) => instructor.status === 'ACCEPTED') ||
    [];

  if (acceptedInstructors.length === 0) {
    errors.push({
      field: 'instructors',
      message: 'At least one accepted instructor is required',
      code: 'NO_ACCEPTED_INSTRUCTORS',
    });
  }

  for (const courseInstructor of acceptedInstructors) {
    const instructor = courseInstructor.instructor;
    if (!instructor.bio?.trim()) {
      errors.push({
        field: 'instructors',
        message: `Instructor ${instructor.name} must have a bio`,
        code: 'INSTRUCTOR_BIO_REQUIRED',
      });
    }
    if (!instructor.headline?.trim()) {
      errors.push({
        field: 'instructors',
        message: `Instructor ${instructor.name} must have a headline`,
        code: 'INSTRUCTOR_HEADLINE_REQUIRED',
      });
    }
    if (!instructor.image) {
      warnings.push({
        field: 'instructors',
        message: `Instructor ${instructor.name} should have a profile image`,
        code: 'INSTRUCTOR_IMAGE_MISSING',
      });
    }
  }

  return { errors, warnings };
}

/**
 * Validate lesson content
 */
interface LessonData {
  title?: string;
  contentType: 'VIDEO' | 'DOCUMENT';
  content?: {
    contentType: 'VIDEO' | 'DOCUMENT';
    mediaAssetId?: string;
    videoPlaybackData?: {
      playbackId?: string;
    };
    body?: string;
  };
}

function validateLessonContent(
  lesson: LessonData,
  chapterTitle: string
): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!lesson.title?.trim()) {
    errors.push({
      field: 'curriculum',
      message: `Lesson in chapter "${chapterTitle}" must have a title`,
      code: 'LESSON_TITLE_REQUIRED',
    });
  }

  if (lesson.contentType === 'VIDEO') {
    const videoContent =
      lesson.content?.contentType === 'VIDEO' ? lesson.content : null;
    const hasVideoContent =
      videoContent?.mediaAssetId || videoContent?.videoPlaybackData?.playbackId;
    if (!hasVideoContent) {
      errors.push({
        field: 'curriculum',
        message: `Video lesson "${lesson.title}" must have video content`,
        code: 'LESSON_NO_VIDEO_CONTENT',
      });
    }
  } else if (lesson.contentType === 'DOCUMENT') {
    const documentContent =
      lesson.content?.contentType === 'DOCUMENT' ? lesson.content : null;
    const hasDocumentContent = documentContent?.body?.trim();
    if (!hasDocumentContent) {
      errors.push({
        field: 'curriculum',
        message: `Document lesson "${lesson.title}" must have text content`,
        code: 'LESSON_NO_DOCUMENT_CONTENT',
      });
    }
  }

  return errors;
}

/**
 * Validate curriculum structure
 */
function validateCurriculum(formData: CourseFormData): ValidationError[] {
  const errors: ValidationError[] = [];

  if (
    !formData.curriculum.chapters ||
    formData.curriculum.chapters.length === 0
  ) {
    errors.push({
      field: 'curriculum',
      message: 'Course must have at least one chapter',
      code: 'NO_CHAPTERS',
    });
    return errors;
  }

  let totalLessons = 0;

  for (const chapter of formData.curriculum.chapters) {
    if (!chapter.title?.trim()) {
      errors.push({
        field: 'curriculum',
        message: `Chapter "${chapter.title || 'Untitled'}" must have a title`,
        code: 'CHAPTER_TITLE_REQUIRED',
      });
    }

    if (!chapter.lessons || chapter.lessons.length === 0) {
      errors.push({
        field: 'curriculum',
        message: `Chapter "${chapter.title}" must have at least one lesson`,
        code: 'CHAPTER_NO_LESSONS',
      });
    } else {
      for (const lesson of chapter.lessons) {
        totalLessons++;
        errors.push(...validateLessonContent(lesson, chapter.title));
      }
    }
  }

  if (totalLessons === 0) {
    errors.push({
      field: 'curriculum',
      message: 'Course must have at least one lesson',
      code: 'NO_LESSONS',
    });
  }

  return errors;
}

/**
 * Validate pricing information
 */
function validatePricing(formData: CourseFormData): ValidationError[] {
  const errors: ValidationError[] = [];

  if (
    formData.pricing.basePrice === null ||
    formData.pricing.basePrice === undefined
  ) {
    errors.push({
      field: 'pricing',
      message: 'Course price must be set (can be 0 for free courses)',
      code: 'PRICE_REQUIRED',
    });
  }

  return errors;
}

/**
 * Validate optional assets and generate warnings
 */
function validateAssets(formData: CourseFormData): ValidationWarning[] {
  const warnings: ValidationWarning[] = [];

  if (!formData.courseInfo.thumbnail) {
    warnings.push({
      field: 'thumbnail',
      message: 'Course thumbnail is recommended for better visibility',
      code: 'THUMBNAIL_MISSING',
    });
  }

  if (!formData.courseInfo.promoVideo) {
    warnings.push({
      field: 'promoVideo',
      message: 'Promotional video is recommended for better engagement',
      code: 'PROMO_VIDEO_MISSING',
    });
  }

  return warnings;
}

/**
 * Comprehensive client-side course validation
 * This provides immediate feedback before server validation
 */
export function validateCourseForPublishing(
  formData: CourseFormData,
  instructorData?: InstructorData[]
): ClientValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  // Validate different aspects of the course
  errors.push(...validateBasicInfo(formData));
  errors.push(...validateLearningObjectives(formData));
  errors.push(...validateCurriculum(formData));
  errors.push(...validatePricing(formData));

  // Validate instructors (returns both errors and warnings)
  const instructorValidation = validateInstructors(instructorData);
  errors.push(...instructorValidation.errors);
  warnings.push(...instructorValidation.warnings);

  // Validate assets (returns warnings only)
  warnings.push(...validateAssets(formData));

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Get validation summary for display
 */
export function getValidationSummary(validation: ClientValidationResult) {
  const { errors, warnings } = validation;

  return {
    totalIssues: errors.length + warnings.length,
    criticalIssues: errors.length,
    recommendations: warnings.length,
    canPublish: errors.length === 0,
    status:
      errors.length === 0
        ? warnings.length === 0
          ? 'perfect'
          : 'ready'
        : 'needs-work',
  };
}

/**
 * Group validation issues by field for better organization
 */
export function groupValidationIssues(validation: ClientValidationResult) {
  const errorsByField: Record<string, ValidationError[]> = {};
  const warningsByField: Record<string, ValidationWarning[]> = {};

  validation.errors.forEach((error) => {
    if (!errorsByField[error.field]) errorsByField[error.field] = [];
    errorsByField[error.field].push(error);
  });

  validation.warnings.forEach((warning) => {
    if (!warningsByField[warning.field]) warningsByField[warning.field] = [];
    warningsByField[warning.field].push(warning);
  });

  return { errorsByField, warningsByField };
}
