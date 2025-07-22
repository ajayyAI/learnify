import { BaseRepository } from '@/core/repositories/base.repository';
import { serializeCourse } from '@/core/utils/bigint-serialization.util';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AssetStatus, PublishStatus } from '@prisma/client';
import { FullCourse, LessonDocumentContent } from '../course.types';
import { CourseTransformationService } from './course-transformation.service';

export interface CourseValidationResult {
  isValid: boolean;
  errors: CourseValidationError[];
  warnings: CourseValidationWarning[];
}

export interface CourseValidationError {
  field: string;
  message: string;
  code: string;
}

export interface CourseValidationWarning {
  field: string;
  message: string;
  code: string;
}

/**
 * Production-ready service for managing course publishing operations
 * Includes comprehensive validation, asset status checks, and business rule enforcement
 */
@Injectable()
export class CoursePublishingService extends BaseRepository {
  constructor(
    private prisma: PrismaService,
    private courseTransformationService: CourseTransformationService,
  ) {
    super('CoursePublishingService');
  }

  /**
   * Publish a course after comprehensive validation
   */
  async publishCourse(courseId: string) {
    this.logger.debug(`Publishing course ${courseId}`);

    const course = await this.getCourseWithRelations(courseId);
    const validation = await this.validateCourseForPublishing(course);

    if (!validation.isValid) {
      throw new BadRequestException({
        message: 'Course validation failed',
        errors: validation.errors,
        warnings: validation.warnings,
      });
    }

    await this.prisma.course.update({
      where: { id: courseId },
      data: {
        status: PublishStatus.PUBLISHED,
        publishedAt: new Date(),
        lastContentUpdateAt: new Date(),
      },
    });

    await this.autoPublishReadyLessons(courseId);
    await this.updateCourseStatistics(courseId);

    const updatedCourse = await this.getCourseWithRelations(courseId);
    const transformedCourse =
      await this.courseTransformationService.transformCourseToResponse(
        updatedCourse,
      );

    this.logger.debug(`Course ${courseId} published successfully`);

    return {
      course: serializeCourse(transformedCourse),
      validation,
    };
  }

  /**
   * Comprehensive course validation for publishing
   */
  private async validateCourseForPublishing(
    course: FullCourse,
  ): Promise<CourseValidationResult> {
    const errors: CourseValidationError[] = [];
    const warnings: CourseValidationWarning[] = [];

    await this.validateBasicCourseInfo(course, errors);
    this.validateInstructors(course, errors, warnings);
    this.validateCurriculum(course, errors, warnings);
    this.validateAssets(course, errors, warnings);
    this.validatePricing(course, errors);
    await this.validateBusinessRules(course, errors, warnings);

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate basic course information
   */
  private async validateBasicCourseInfo(
    course: FullCourse,
    errors: CourseValidationError[],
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
    errors: CourseValidationError[],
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
    errors: CourseValidationError[],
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
  private validateCourseMeta(
    course: FullCourse,
    errors: CourseValidationError[],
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
    }

    if (!course.language || course.language.trim() === '') {
      errors.push({
        field: 'language',
        message: 'Course language is required',
        code: 'LANGUAGE_REQUIRED',
      });
    }
  }

  /**
   * Validate instructors
   */
  private validateInstructors(
    course: FullCourse,
    errors: CourseValidationError[],
    warnings: CourseValidationWarning[],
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
   * Validate curriculum and content
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: no
  private validateCurriculum(
    course: FullCourse,
    errors: CourseValidationError[],
    _warnings: CourseValidationWarning[],
  ) {
    if (!course.chapters || course.chapters.length === 0) {
      errors.push({
        field: 'curriculum',
        message: 'Course must have at least one chapter',
        code: 'NO_CHAPTERS',
      });
      return;
    }

    let totalLessons = 0;
    let lessonsWithContent = 0;

    for (const chapter of course.chapters) {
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
        continue;
      }

      for (const lesson of chapter.lessons) {
        totalLessons++;

        if (!lesson.title?.trim()) {
          errors.push({
            field: 'curriculum',
            message: `Lesson in chapter "${chapter.title}" must have a title`,
            code: 'LESSON_TITLE_REQUIRED',
          });
        }

        const contentValidation = this.validateLessonContent(lesson);
        if (contentValidation.hasContent) {
          lessonsWithContent++;
        } else {
          errors.push({
            field: 'curriculum',
            message: `Lesson "${lesson.title}" must have ${lesson.contentType.toLowerCase()} content`,
            code: contentValidation.errorCode,
          });
        }

        if (lesson.status === 'PUBLISHED' && !contentValidation.hasContent) {
          errors.push({
            field: 'curriculum',
            message: `Published lesson "${lesson.title}" must have valid content`,
            code: 'PUBLISHED_LESSON_NO_CONTENT',
          });
        }
      }
    }

    if (totalLessons === 0) {
      errors.push({
        field: 'curriculum',
        message: 'Course must have at least one lesson',
        code: 'NO_LESSONS',
      });
    } else if (lessonsWithContent < totalLessons) {
      const lessonsWithoutContent = totalLessons - lessonsWithContent;
      errors.push({
        field: 'curriculum',
        message: `${lessonsWithoutContent} lesson(s) are missing content`,
        code: 'LESSONS_WITHOUT_CONTENT',
      });
    }
  }

  /**
   * Validate lesson content based on type and asset status
   */
  private validateLessonContent(
    lesson: FullCourse['chapters'][0]['lessons'][0],
  ): { hasContent: boolean; errorCode: string } {
    if (lesson.contentType === 'VIDEO') {
      if (!lesson.mediaAssetId || !lesson.mediaAsset) {
        return { hasContent: false, errorCode: 'LESSON_NO_VIDEO_ASSET' };
      }

      if (lesson.mediaAsset.status !== AssetStatus.READY) {
        return { hasContent: false, errorCode: 'LESSON_VIDEO_NOT_READY' };
      }

      if (!lesson.mediaAsset.muxPlaybackId) {
        return { hasContent: false, errorCode: 'LESSON_VIDEO_NO_PLAYBACK' };
      }

      return { hasContent: true, errorCode: '' };
    }

    if (lesson.contentType === 'DOCUMENT') {
      const content = lesson.content as unknown as LessonDocumentContent | null;
      if (!content || !content.body?.trim()) {
        return { hasContent: false, errorCode: 'LESSON_NO_DOCUMENT_CONTENT' };
      }

      if (content.body.length < 50) {
        return { hasContent: false, errorCode: 'LESSON_DOCUMENT_TOO_SHORT' };
      }

      return { hasContent: true, errorCode: '' };
    }

    return { hasContent: false, errorCode: 'LESSON_UNKNOWN_CONTENT_TYPE' };
  }

  /**
   * Validate assets (thumbnail, promo video)
   */
  private validateAssets(
    course: FullCourse,
    errors: CourseValidationError[],
    warnings: CourseValidationWarning[],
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
  private validatePricing(
    course: FullCourse,
    errors: CourseValidationError[],
  ): void {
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
    errors: CourseValidationError[],
    warnings: CourseValidationWarning[],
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

  /**
   * Auto-publish lessons that have valid content
   */
  private async autoPublishReadyLessons(courseId: string): Promise<void> {
    const lessons = await this.prisma.lesson.findMany({
      where: {
        chapter: {
          courseId: courseId,
        },
        status: PublishStatus.DRAFT,
      },
      include: {
        mediaAsset: true,
        resources: {
          include: {
            asset: {
              select: {
                id: true,
                fileName: true,
                mimeType: true,
                objectKey: true,
                status: true,
              },
            },
          },
        },
      },
    });

    const lessonsToPublish: string[] = [];

    for (const lesson of lessons) {
      const contentValidation = this.validateLessonContent(lesson);
      if (contentValidation.hasContent) {
        lessonsToPublish.push(lesson.id);
      }
    }

    if (lessonsToPublish.length > 0) {
      await this.prisma.lesson.updateMany({
        where: {
          id: { in: lessonsToPublish },
        },
        data: {
          status: PublishStatus.PUBLISHED,
          publishedAt: new Date(),
        },
      });

      this.logger.debug(
        `Auto-published ${lessonsToPublish.length} lessons for course ${courseId}`,
      );
    }
  }

  /**
   * Update course statistics after publishing
   */
  private async updateCourseStatistics(courseId: string): Promise<void> {
    const stats = await this.prisma.lesson.aggregate({
      where: {
        chapter: {
          courseId: courseId,
        },
        status: PublishStatus.PUBLISHED,
      },
      _sum: {
        durationSeconds: true,
      },
      _count: {
        id: true,
      },
    });

    await this.prisma.course.update({
      where: { id: courseId },
      data: {
        durationSeconds: stats._sum.durationSeconds || 0,
        lessonCount: stats._count.id || 0,
      },
    });
  }

  /**
   * Get course with all necessary relations for validation
   */
  private async getCourseWithRelations(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId, deletedAt: null },
      include: {
        category: true,
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            bio: true,
            headline: true,
          },
        },
        thumbnail: true,
        promoVideo: true,
        chapters: {
          include: {
            lessons: {
              include: {
                mediaAsset: true,
                resources: {
                  include: {
                    asset: {
                      select: {
                        id: true,
                        fileName: true,
                        mimeType: true,
                        objectKey: true,
                        status: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        instructors: {
          include: {
            instructor: true,
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID '${courseId}' not found`);
    }

    return course;
  }

  /**
   * Validate course without publishing (for pre-publish checks)
   */
  async validateCourse(courseId: string): Promise<CourseValidationResult> {
    const course = await this.getCourseWithRelations(courseId);
    return this.validateCourseForPublishing(course);
  }

  /**
   * Unpublish a course (set back to draft)
   */
  async unpublishCourse(courseId: string) {
    this.logger.debug(`Unpublishing course ${courseId}`);

    const course = await this.prisma.course.findUnique({
      where: { id: courseId, deletedAt: null },
      include: {
        _count: {
          select: {
            enrollments: true,
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID '${courseId}' not found`);
    }

    if (course._count.enrollments > 0) {
      throw new BadRequestException(
        'Cannot unpublish a course that has active enrollments',
      );
    }

    const updatedCourse = await this.prisma.course.update({
      where: { id: courseId },
      data: {
        status: PublishStatus.DRAFT,
        publishedAt: null,
      },
    });

    this.logger.debug(`Course ${courseId} unpublished successfully`);

    return serializeCourse(updatedCourse);
  }
}
