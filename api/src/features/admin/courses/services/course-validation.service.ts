import { ValidationError, ValidationWarning } from '@/core/types';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { AssetStatus, PublishStatus } from '@prisma/client';
import { FullCourse } from '../course.types';
import {
  CourseValidationResult,
  LessonValidationSummary,
} from '../types/publishing.types';
import { LessonValidationService } from './lesson-validation.service';

/**
 * Pure validation service for courses - no transactions, just validation logic
 */
@Injectable()
export class CourseValidationService {
  constructor(
    private prisma: PrismaService,
    private lessonValidationService: LessonValidationService,
  ) {}

  /**
   * Comprehensive course validation for publishing
   */
  async validateCourseForPublishing(
    course: FullCourse,
  ): Promise<CourseValidationResult> {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    await this.validateBasicCourseInfo(course, errors);
    this.validateInstructors(course, errors, warnings);

    // Comprehensive curriculum validation with lesson validation
    const lessonValidations = await this.validateCurriculum(
      course,
      errors,
      warnings,
    );

    this.validateAssets(course, errors, warnings);
    this.validatePricing(course, errors);
    await this.validateBusinessRules(course, errors, warnings);

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      lessonValidations,
    };
  }

  /**
   * Validate basic course information
   */
  private async validateBasicCourseInfo(
    course: FullCourse,
    errors: ValidationError[],
  ): Promise<void> {
    this.validateCourseTexts(course, errors);
    await this.validateCourseCategory(course, errors);
    this.validateCourseMeta(course, errors);
  }

  /**
   * Validate course text fields (title, subtitle, description)
   */
  private validateCourseTexts(
    course: FullCourse,
    errors: ValidationError[],
  ): void {
    if (!course.title?.trim()) {
      errors.push({
        field: 'title',
        message: 'Course title is required',
        code: 'TITLE_REQUIRED',
      });
    } else if (course.title.length > 100) {
      errors.push({
        field: 'title',
        message: 'Course title cannot exceed 100 characters',
        code: 'TITLE_TOO_LONG',
      });
    }

    if (!course.subtitle?.trim()) {
      errors.push({
        field: 'subtitle',
        message: 'Course subtitle is required',
        code: 'SUBTITLE_REQUIRED',
      });
    } else if (course.subtitle.length > 200) {
      errors.push({
        field: 'subtitle',
        message: 'Course subtitle cannot exceed 200 characters',
        code: 'SUBTITLE_TOO_LONG',
      });
    }

    if (!course.description?.trim()) {
      errors.push({
        field: 'description',
        message: 'Course description is required',
        code: 'DESCRIPTION_REQUIRED',
      });
    } else if (course.description.length < 100) {
      errors.push({
        field: 'description',
        message: 'Course description must be at least 100 characters',
        code: 'DESCRIPTION_TOO_SHORT',
      });
    }
  }

  /**
   * Validate course category
   */
  private async validateCourseCategory(
    course: FullCourse,
    errors: ValidationError[],
  ): Promise<void> {
    if (course.categoryId) {
      const categoryExists = await this.prisma.category.findUnique({
        where: { id: course.categoryId },
      });
      if (!categoryExists) {
        errors.push({
          field: 'category',
          message: 'Selected category does not exist',
          code: 'CATEGORY_NOT_FOUND',
        });
      }
    } else {
      errors.push({
        field: 'category',
        message: 'Course category is required',
        code: 'CATEGORY_REQUIRED',
      });
    }
  }

  /**
   * Validate course metadata (level, objectives, language)
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: no
  private validateCourseMeta(
    course: FullCourse,
    errors: ValidationError[],
  ): void {
    if (!course.level) {
      errors.push({
        field: 'level',
        message: 'Course level is required',
        code: 'LEVEL_REQUIRED',
      });
    }

    if (!course.learningObjectives || course.learningObjectives.length < 3) {
      errors.push({
        field: 'learningObjectives',
        message: 'At least 3 learning objectives are required',
        code: 'LEARNING_OBJECTIVES_INSUFFICIENT',
      });
    } else {
      const validObjectives = course.learningObjectives.filter((obj: string) =>
        obj?.trim(),
      );
      if (validObjectives.length < 3) {
        errors.push({
          field: 'learningObjectives',
          message: 'At least 3 non-empty learning objectives are required',
          code: 'LEARNING_OBJECTIVES_EMPTY',
        });
      }

      // Validate individual objectives
      for (const objective of validObjectives) {
        if (objective.length < 10) {
          errors.push({
            field: 'learningObjectives',
            message:
              'Learning objectives should be at least 10 characters long',
            code: 'LEARNING_OBJECTIVE_TOO_SHORT',
          });
        }
        if (objective.length > 200) {
          errors.push({
            field: 'learningObjectives',
            message: 'Learning objectives should not exceed 200 characters',
            code: 'LEARNING_OBJECTIVE_TOO_LONG',
          });
        }
      }

      if (validObjectives.length > 10) {
        errors.push({
          field: 'learningObjectives',
          message:
            'Too many learning objectives. Keep it focused with maximum 10 objectives.',
          code: 'LEARNING_OBJECTIVES_TOO_MANY',
        });
      }
    }

    // Validate prerequisites if provided
    if (course.prerequisites && course.prerequisites.length > 0) {
      const validPrerequisites = course.prerequisites.filter((prereq: string) =>
        prereq?.trim(),
      );

      for (const prerequisite of validPrerequisites) {
        if (prerequisite.length < 5) {
          errors.push({
            field: 'prerequisites',
            message: 'Prerequisites should be at least 5 characters long',
            code: 'PREREQUISITE_TOO_SHORT',
          });
        }
        if (prerequisite.length > 150) {
          errors.push({
            field: 'prerequisites',
            message: 'Prerequisites should not exceed 150 characters',
            code: 'PREREQUISITE_TOO_LONG',
          });
        }
      }

      if (validPrerequisites.length > 8) {
        errors.push({
          field: 'prerequisites',
          message: 'Too many prerequisites. Consider limiting to 8 or fewer.',
          code: 'PREREQUISITES_TOO_MANY',
        });
      }
    }

    if (!course.language || course.language.trim() === '') {
      errors.push({
        field: 'language',
        message: 'Course language is required',
        code: 'LANGUAGE_REQUIRED',
      });
    } else {
      const validLanguageCodes = [
        'en',
        'es',
        'fr',
        'de',
        'it',
        'pt',
        'ru',
        'zh',
        'ja',
        'ko',
        'ar',
        'hi',
      ];
      if (!validLanguageCodes.includes(course.language.toLowerCase())) {
        errors.push({
          field: 'language',
          message: 'Please use a valid language code (e.g., en, es, fr, de)',
          code: 'LANGUAGE_INVALID_CODE',
        });
      }
    }
  }

  /**
   * Validate instructors
   */
  private validateInstructors(
    course: FullCourse,
    errors: ValidationError[],
    warnings: ValidationWarning[],
  ) {
    const instructors = course.instructors || [];

    if (instructors.length === 0) {
      errors.push({
        field: 'instructors',
        message: 'At least one instructor must be assigned to the course',
        code: 'NO_INSTRUCTORS',
      });
      return;
    }

    const acceptedInstructors = instructors.filter(
      (ci) => ci.status === 'ACCEPTED',
    );

    if (acceptedInstructors.length === 0) {
      errors.push({
        field: 'instructors',
        message: 'At least one instructor must accept the invitation',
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
  }

  /**
   * Validate curriculum and content using lesson validation service
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: no
  private async validateCurriculum(
    course: FullCourse,
    errors: ValidationError[],
    warnings: ValidationWarning[],
  ): Promise<LessonValidationSummary[]> {
    if (!course.chapters || course.chapters.length === 0) {
      errors.push({
        field: 'curriculum',
        message: 'Course must have at least one chapter',
        code: 'NO_CHAPTERS',
      });
      return [];
    }

    let totalLessons = 0;
    const lessonValidations: LessonValidationSummary[] = [];

    // Validate chapters and lessons
    for (const chapter of course.chapters) {
      this.validateChapterStructure(chapter, errors);

      if (!chapter.lessons || chapter.lessons.length === 0) {
        errors.push({
          field: 'curriculum',
          message: `Chapter "${chapter.title}" must have at least one lesson`,
          code: 'CHAPTER_NO_LESSONS',
        });
        continue;
      }

      // Validate each lesson using the lesson validation service
      for (const lesson of chapter.lessons) {
        totalLessons++;

        try {
          const lessonValidation =
            await this.lessonValidationService.validateLesson(lesson.id);

          lessonValidations.push({
            lessonId: lesson.id,
            lessonTitle: lesson.title || 'Untitled Lesson',
            chapterTitle: chapter.title || 'Untitled Chapter',
            validation: lessonValidation,
          });

          // Add lesson errors to course errors with context
          if (!lessonValidation.isValid) {
            for (const error of lessonValidation.errors) {
              errors.push({
                field: 'curriculum',
                message: `Lesson "${lesson.title}" in chapter "${chapter.title}": ${error.message}`,
                code: error.code,
              });
            }
          }

          // Add lesson warnings to course warnings
          for (const warning of lessonValidation.warnings) {
            warnings.push({
              field: 'curriculum',
              message: `Lesson "${lesson.title}" in chapter "${chapter.title}": ${warning.message}`,
              code: warning.code,
            });
          }
        } catch (_error) {
          errors.push({
            field: 'curriculum',
            message: `Failed to validate lesson "${lesson.title}" in chapter "${chapter.title}"`,
            code: 'LESSON_VALIDATION_FAILED',
          });
        }
      }
    }

    // Overall course structure validation
    if (totalLessons === 0) {
      errors.push({
        field: 'curriculum',
        message: 'Course must have at least one lesson',
        code: 'NO_LESSONS',
      });
    }

    // Validate course structure and duration
    this.validateCourseStructure(course, errors, warnings, totalLessons);

    return lessonValidations;
  }

  /**
   * Validate chapter structure
   */
  private validateChapterStructure(
    chapter: FullCourse['chapters'][0],
    errors: ValidationError[],
  ): void {
    if (!chapter.title?.trim()) {
      errors.push({
        field: 'curriculum',
        message: `Chapter "${chapter.title || 'Untitled'}" must have a title`,
        code: 'CHAPTER_TITLE_REQUIRED',
      });
    } else if (chapter.title.length > 100) {
      errors.push({
        field: 'curriculum',
        message: `Chapter "${chapter.title}" title cannot exceed 100 characters`,
        code: 'CHAPTER_TITLE_TOO_LONG',
      });
    }

    if (chapter.description && chapter.description.length > 500) {
      errors.push({
        field: 'curriculum',
        message: `Chapter "${chapter.title}" description cannot exceed 500 characters`,
        code: 'CHAPTER_DESCRIPTION_TOO_LONG',
      });
    }

    if (chapter.lessons && chapter.lessons.length > 20) {
      errors.push({
        field: 'curriculum',
        message: `Chapter "${chapter.title}" has too many lessons (${chapter.lessons.length}). Consider splitting into multiple chapters.`,
        code: 'CHAPTER_TOO_MANY_LESSONS',
      });
    }
  }

  /**
   * Validate course structure and duration standards
   */
  private validateCourseStructure(
    course: FullCourse,
    errors: ValidationError[],
    warnings: ValidationWarning[],
    totalLessons: number,
  ): void {
    if (totalLessons < 2) {
      errors.push({
        field: 'curriculum',
        message:
          'Course should have at least 5 lessons for a complete learning experience',
        code: 'COURSE_TOO_FEW_LESSONS',
      });
    }

    if (totalLessons > 200) {
      warnings.push({
        field: 'curriculum',
        message:
          'Course has many lessons. Consider breaking into multiple courses or learning paths.',
        code: 'COURSE_TOO_MANY_LESSONS',
      });
    }

    // Validate course duration if available
    if (course.durationSeconds) {
      const durationHours = course.durationSeconds / 3600;

      if (durationHours < 0.5) {
        warnings.push({
          field: 'duration',
          message:
            'Course duration is too short. Minimum 30 minutes recommended.',
          code: 'COURSE_DURATION_TOO_SHORT',
        });
      }

      if (durationHours > 50) {
        warnings.push({
          field: 'duration',
          message:
            'Course is very long. Consider breaking into multiple courses.',
          code: 'COURSE_DURATION_TOO_LONG',
        });
      }
    }

    // Validate chapter distribution
    if (course.chapters.length === 1 && totalLessons > 10) {
      warnings.push({
        field: 'curriculum',
        message:
          'Consider organizing lessons into multiple chapters for better structure.',
        code: 'COURSE_NEEDS_MORE_CHAPTERS',
      });
    }

    if (course.chapters.length > 15) {
      warnings.push({
        field: 'curriculum',
        message:
          'Too many chapters may overwhelm students. Consider consolidating.',
        code: 'COURSE_TOO_MANY_CHAPTERS',
      });
    }
  }

  /**
   * Validate assets (thumbnail, promo video)
   */
  private validateAssets(
    course: FullCourse,
    errors: ValidationError[],
    warnings: ValidationWarning[],
  ) {
    if (!course.thumbnailId) {
      warnings.push({
        field: 'thumbnail',
        message: 'Course thumbnail is recommended for better visibility',
        code: 'THUMBNAIL_MISSING',
      });
    } else if (
      course.thumbnail &&
      course.thumbnail.status !== AssetStatus.READY
    ) {
      errors.push({
        field: 'thumbnail',
        message: 'Course thumbnail is not ready for publishing',
        code: 'THUMBNAIL_NOT_READY',
      });
    }

    if (!course.promoVideoId) {
      warnings.push({
        field: 'promoVideo',
        message: 'Promotional video is recommended for better engagement',
        code: 'PROMO_VIDEO_MISSING',
      });
    } else if (
      course.promoVideo &&
      course.promoVideo.status !== AssetStatus.READY
    ) {
      errors.push({
        field: 'promoVideo',
        message: 'Promotional video is not ready for publishing',
        code: 'PROMO_VIDEO_NOT_READY',
      });
    }
  }

  /**
   * Validate pricing
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: no
  private validatePricing(course: FullCourse, errors: ValidationError[]): void {
    if (course.price === null || course.price === undefined) {
      errors.push({
        field: 'pricing',
        message: 'Course price must be set (can be 0 for free courses)',
        code: 'PRICE_REQUIRED',
      });
    } else {
      const price = Number(course.price);

      if (price < 0) {
        errors.push({
          field: 'pricing',
          message: 'Course price cannot be negative',
          code: 'NEGATIVE_PRICE',
        });
      }

      if (course.salePrice !== null && course.salePrice !== undefined) {
        const salePrice = Number(course.salePrice);

        if (salePrice < 0) {
          errors.push({
            field: 'pricing',
            message: 'Sale price cannot be negative',
            code: 'NEGATIVE_SALE_PRICE',
          });
        } else if (salePrice >= price) {
          errors.push({
            field: 'pricing',
            message: 'Sale price must be less than the regular price',
            code: 'INVALID_SALE_PRICE',
          });
        }

        if (
          course.salePriceEndDate &&
          new Date(course.salePriceEndDate) <= new Date()
        ) {
          errors.push({
            field: 'pricing',
            message: 'Sale end date must be in the future',
            code: 'SALE_END_DATE_PAST',
          });
        }
      }
    }
  }

  /**
   * Validate business rules
   */
  private async validateBusinessRules(
    course: FullCourse,
    errors: ValidationError[],
    warnings: ValidationWarning[],
  ): Promise<void> {
    const existingCourse = await this.prisma.course.findFirst({
      where: {
        slug: course.slug,
        id: { not: course.id },
        deletedAt: null,
      },
    });

    if (existingCourse) {
      errors.push({
        field: 'slug',
        message: 'Course URL slug must be unique',
        code: 'SLUG_NOT_UNIQUE',
      });
    }

    if (course.status === PublishStatus.PUBLISHED) {
      const enrollmentCount = await this.prisma.enrollment.count({
        where: { courseId: course.id },
      });

      if (enrollmentCount > 0) {
        warnings.push({
          field: 'general',
          message: `Course has ${enrollmentCount} existing enrollment(s). Changes may affect students.`,
          code: 'EXISTING_ENROLLMENTS',
        });
      }
    }
  }
}
