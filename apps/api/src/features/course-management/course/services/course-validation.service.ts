import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger } from "@nestjs/common";
import {
  AssetStatus,
  ContentType,
  Course,
  PaymentStatus,
  PublishStatus,
} from "@prisma/client";
import {
  LOG_MESSAGES,
  VALIDATION_ERRORS,
  VALIDATION_THRESHOLDS,
} from "../constants/course.constants";
import { UpdateCourseDto } from "../dto";
import {
  CourseMetrics,
  DependencyCount,
  ValidationResult,
} from "../interfaces/course.interfaces";

/**
 * Service responsible for course validation logic
 */
@Injectable()
export class CourseValidationService {
  private readonly logger = new Logger(CourseValidationService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Validates a course for publishing
   * @param course - Course to validate
   * @returns Validation result with errors if any
   */
  async validateForPublish(course: Course): Promise<ValidationResult> {
    this.logger.debug(
      LOG_MESSAGES.VALIDATING_COURSE_PUBLISH.replace("%s", course.id),
    );
    const errors: string[] = [];

    // === ESSENTIAL INFORMATION VALIDATION ===
    this.validateEssentialInformation(course, errors);

    // === CATEGORY VALIDATION ===
    await this.validateCategory(course, errors);

    // === MEDIA ASSETS VALIDATION ===
    await this.validateMediaAssets(course, errors);

    // === COURSE METADATA VALIDATION ===
    this.validateCourseMetadata(course, errors);

    // === PRICING VALIDATION ===
    this.validatePricing(course, errors);

    // === COURSE CONTENT VALIDATION ===
    await this.validateCourseContent(course, errors);

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Checks if a course has dependencies that would prevent status changes
   * @param courseId - Course ID to check
   * @returns Counts of various dependencies
   */
  async checkCourseDependencies(courseId: string): Promise<DependencyCount> {
    this.logger.debug(
      LOG_MESSAGES.CHECKING_COURSE_DEPENDENCIES.replace("%s", courseId),
    );

    // Count active enrollments
    const activeEnrollments = await this.prisma.enrollment.count({
      where: {
        courseId,
        status: {
          in: ["ACTIVE", "COMPLETED"],
        },
      },
    });

    // Count pending payments
    const pendingPayments = await this.prisma.payment.count({
      where: {
        courseId,
        status: PaymentStatus.PENDING,
      },
    });

    return {
      activeEnrollments,
      pendingPayments,
    };
  }

  /**
   * Validates a course for unpublishing
   * @param courseId - Course ID to validate
   * @returns Validation result with errors if any
   */
  async validateForUnpublish(courseId: string): Promise<ValidationResult> {
    this.logger.debug(
      LOG_MESSAGES.VALIDATING_COURSE_UNPUBLISH.replace("%s", courseId),
    );

    const dependencies = await this.checkCourseDependencies(courseId);
    const errors: string[] = [];

    if (dependencies.activeEnrollments > 0) {
      errors.push(
        VALIDATION_ERRORS.UNPUBLISH_WITH_ENROLLMENTS.replace(
          "%s",
          String(dependencies.activeEnrollments),
        ),
      );
    }

    if (dependencies.pendingPayments > 0) {
      errors.push(
        VALIDATION_ERRORS.UNPUBLISH_WITH_PAYMENTS.replace(
          "%s",
          String(dependencies.pendingPayments),
        ),
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validates a course for archiving
   * @param courseId - Course ID to validate
   * @returns Validation result with errors if any
   */
  async validateForArchive(courseId: string): Promise<ValidationResult> {
    this.logger.debug(
      LOG_MESSAGES.VALIDATING_COURSE_ARCHIVE.replace("%s", courseId),
    );

    const dependencies = await this.checkCourseDependencies(courseId);
    const errors: string[] = [];

    if (dependencies.activeEnrollments > 0) {
      errors.push(
        VALIDATION_ERRORS.ARCHIVE_WITH_ENROLLMENTS.replace(
          "%s",
          String(dependencies.activeEnrollments),
        ),
      );
    }

    if (dependencies.pendingPayments > 0) {
      errors.push(
        VALIDATION_ERRORS.ARCHIVE_WITH_PAYMENTS.replace(
          "%s",
          String(dependencies.pendingPayments),
        ),
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Calculates course metrics (duration, lesson count)
   * @param courseId - Course ID
   * @returns Course metrics
   */
  async calculateCourseMetrics(courseId: string): Promise<CourseMetrics> {
    this.logger.debug(
      LOG_MESSAGES.CALCULATING_COURSE_METRICS.replace("%s", courseId),
    );

    const chapters = await this.prisma.courseChapter.findMany({
      where: { courseId },
      include: {
        lessons: true,
      },
    });

    let totalDurationSeconds = 0;
    let totalLessonCount = 0;

    for (const chapter of chapters) {
      totalLessonCount += chapter.lessons.length;
      for (const lesson of chapter.lessons) {
        if (lesson.durationSeconds) {
          totalDurationSeconds += lesson.durationSeconds;
        }
      }
    }

    return {
      totalDurationSeconds,
      totalLessonCount,
    };
  }

  /**
   * Validates updates to ensure they don't violate any constraints
   * @param courseId - Course ID to validate update for
   * @param updateData - Update data
   * @returns Validation result with errors if any
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  async validateUpdate(
    courseId: string,
    updateData: UpdateCourseDto,
  ): Promise<ValidationResult> {
    this.logger.debug(
      LOG_MESSAGES.VALIDATING_COURSE_UPDATE.replace("%s", courseId),
    );
    const errors: string[] = [];
    const course = await this.prisma.course.findUnique({
      where: { id: courseId, deletedAt: null },
    });

    if (!course) {
      errors.push(VALIDATION_ERRORS.COURSE_NOT_FOUND);
      return { isValid: false, errors };
    }

    // If course is published, restrict certain changes
    if (course.status === PublishStatus.PUBLISHED) {
      if (updateData.price && !course.price?.equals(updateData.price)) {
        // Check if there are active enrollments
        const { activeEnrollments } =
          await this.checkCourseDependencies(courseId);

        if (activeEnrollments > 0) {
          errors.push(VALIDATION_ERRORS.CANNOT_CHANGE_PRICE_WITH_ENROLLMENTS);
        }
      }
    }

    // Validate title if provided
    if (updateData.title !== undefined) {
      if (!updateData.title?.trim()) {
        errors.push(VALIDATION_ERRORS.TITLE_REQUIRED);
      } else if (
        updateData.title.trim().length < VALIDATION_THRESHOLDS.MIN_TITLE_LENGTH
      ) {
        errors.push(VALIDATION_ERRORS.TITLE_TOO_SHORT);
      } else if (
        updateData.title.trim().length > VALIDATION_THRESHOLDS.MAX_TITLE_LENGTH
      ) {
        errors.push(VALIDATION_ERRORS.TITLE_TOO_LONG);
      }
    }

    // Validate subtitle if provided
    if (updateData.subtitle !== undefined) {
      if (!updateData.subtitle?.trim()) {
        errors.push(VALIDATION_ERRORS.SUBTITLE_REQUIRED);
      } else if (
        updateData.subtitle.trim().length <
        VALIDATION_THRESHOLDS.MIN_SUBTITLE_LENGTH
      ) {
        errors.push(VALIDATION_ERRORS.SUBTITLE_TOO_SHORT);
      } else if (
        updateData.subtitle.trim().length >
        VALIDATION_THRESHOLDS.MAX_SUBTITLE_LENGTH
      ) {
        errors.push(VALIDATION_ERRORS.SUBTITLE_TOO_LONG);
      }
    }

    // Validate category if provided
    if (updateData.categoryId) {
      const categoryExists = await this.prisma.category.findUnique({
        where: { id: updateData.categoryId },
      });
      if (!categoryExists) {
        errors.push(
          VALIDATION_ERRORS.CATEGORY_NOT_FOUND.replace(
            "%s",
            updateData.categoryId,
          ),
        );
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validates course essential information
   * @param course - Course to validate
   * @param errors - Array to add errors to
   * @private
   */
  private validateEssentialInformation(course: Course, errors: string[]): void {
    if (!course.title?.trim()) {
      errors.push(VALIDATION_ERRORS.TITLE_REQUIRED);
    } else if (
      course.title.trim().length < VALIDATION_THRESHOLDS.MIN_TITLE_LENGTH
    ) {
      errors.push(VALIDATION_ERRORS.TITLE_TOO_SHORT);
    } else if (
      course.title.trim().length > VALIDATION_THRESHOLDS.MAX_TITLE_LENGTH
    ) {
      errors.push(VALIDATION_ERRORS.TITLE_TOO_LONG);
    }

    if (!course.subtitle?.trim()) {
      errors.push(VALIDATION_ERRORS.SUBTITLE_REQUIRED);
    } else if (
      course.subtitle.trim().length < VALIDATION_THRESHOLDS.MIN_SUBTITLE_LENGTH
    ) {
      errors.push(VALIDATION_ERRORS.SUBTITLE_TOO_SHORT);
    } else if (
      course.subtitle.trim().length > VALIDATION_THRESHOLDS.MAX_SUBTITLE_LENGTH
    ) {
      errors.push(VALIDATION_ERRORS.SUBTITLE_TOO_LONG);
    }

    if (!course.description?.trim()) {
      errors.push(VALIDATION_ERRORS.DESCRIPTION_REQUIRED);
    } else if (
      course.description.trim().length <
      VALIDATION_THRESHOLDS.MIN_DESCRIPTION_LENGTH
    ) {
      errors.push(VALIDATION_ERRORS.DESCRIPTION_TOO_SHORT);
    }
  }

  /**
   * Validates course category
   * @param course - Course to validate
   * @param errors - Array to add errors to
   * @private
   */
  private async validateCategory(
    course: Course,
    errors: string[],
  ): Promise<void> {
    if (course.categoryId) {
      const categoryExists = await this.prisma.category.findUnique({
        where: { id: course.categoryId },
      });
      if (!categoryExists) {
        errors.push(
          VALIDATION_ERRORS.CATEGORY_NOT_FOUND.replace("%s", course.categoryId),
        );
      }
    } else {
      errors.push(VALIDATION_ERRORS.CATEGORY_REQUIRED);
    }
  }

  /**
   * Validates course media assets
   * @param course - Course to validate
   * @param errors - Array to add errors to
   * @private
   */
  private async validateMediaAssets(
    course: Course,
    errors: string[],
  ): Promise<void> {
    if (course.thumbnailId) {
      const thumbnail = await this.prisma.asset.findUnique({
        where: { id: course.thumbnailId },
      });
      if (!thumbnail) {
        errors.push(VALIDATION_ERRORS.THUMBNAIL_NOT_FOUND);
      } else if (thumbnail.status !== AssetStatus.READY) {
        errors.push(VALIDATION_ERRORS.THUMBNAIL_NOT_READY);
      }
    } else {
      errors.push(VALIDATION_ERRORS.THUMBNAIL_REQUIRED);
    }

    if (course.promoVideoId) {
      const promoVideo = await this.prisma.asset.findUnique({
        where: { id: course.promoVideoId },
      });
      if (!promoVideo) {
        errors.push(VALIDATION_ERRORS.PROMO_VIDEO_NOT_FOUND);
      } else if (promoVideo.status !== AssetStatus.READY) {
        errors.push(VALIDATION_ERRORS.PROMO_VIDEO_NOT_READY);
      }
    }
  }

  /**
   * Validates course metadata
   * @param course - Course to validate
   * @param errors - Array to add errors to
   * @private
   */
  private validateCourseMetadata(course: Course, errors: string[]): void {
    if (!course.level) {
      errors.push(VALIDATION_ERRORS.LEVEL_REQUIRED);
    }

    if (!course.language || course.language.trim().length === 0) {
      errors.push(VALIDATION_ERRORS.LANGUAGE_REQUIRED);
    }

    if (!course.learningObjectives || course.learningObjectives.length === 0) {
      errors.push(VALIDATION_ERRORS.LEARNING_OBJECTIVES_REQUIRED);
    } else {
      for (let i = 0; i < course.learningObjectives.length; i++) {
        const objective = course.learningObjectives[i];
        if (
          !objective ||
          objective.trim().length < VALIDATION_THRESHOLDS.MIN_OBJECTIVE_LENGTH
        ) {
          errors.push(
            VALIDATION_ERRORS.LEARNING_OBJECTIVE_TOO_SHORT.replace(
              "%s",
              String(i + 1),
            ),
          );
        }
      }

      if (
        course.learningObjectives.length <
        VALIDATION_THRESHOLDS.MIN_LEARNING_OBJECTIVES
      ) {
        errors.push(VALIDATION_ERRORS.NOT_ENOUGH_LEARNING_OBJECTIVES);
      }
    }
  }

  /**
   * Validates course pricing
   * @param course - Course to validate
   * @param errors - Array to add errors to
   * @private
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  private validatePricing(course: Course, errors: string[]): void {
    if (course.price && course.price.toNumber() > 0) {
      // Additional validations for paid courses
      if (course.price.toNumber() < VALIDATION_THRESHOLDS.MIN_PRICE) {
        errors.push(VALIDATION_ERRORS.PRICE_TOO_LOW);
      }

      // Validate sale price if present
      if (course.salePrice) {
        if (course.salePrice.toNumber() <= 0) {
          errors.push(VALIDATION_ERRORS.SALE_PRICE_MUST_BE_POSITIVE);
        }
        if (course.salePrice.toNumber() >= course.price.toNumber()) {
          errors.push(VALIDATION_ERRORS.SALE_PRICE_MUST_BE_LESS_THAN_PRICE);
        }

        // Validate sale end date if present
        if (course.salePriceEndDate) {
          const now = new Date();
          if (course.salePriceEndDate <= now) {
            errors.push(VALIDATION_ERRORS.SALE_END_DATE_MUST_BE_FUTURE);
          }
        } else {
          errors.push(VALIDATION_ERRORS.SALE_END_DATE_REQUIRED);
        }
      }
    }
  }

  /**
   * Validates course content
   * @param course - Course to validate
   * @param errors - Array to add errors to
   * @private
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  private async validateCourseContent(
    course: Course,
    errors: string[],
  ): Promise<void> {
    const chapters = await this.prisma.courseChapter.findMany({
      where: { courseId: course.id },
      include: {
        lessons: {
          include: {
            mediaAsset: true,
          },
        },
      },
      orderBy: { displayOrder: "asc" },
    });

    if (chapters.length === 0) {
      errors.push(VALIDATION_ERRORS.CHAPTERS_REQUIRED);
    } else if (chapters.length < VALIDATION_THRESHOLDS.MIN_CHAPTERS) {
      errors.push(VALIDATION_ERRORS.NOT_ENOUGH_CHAPTERS);
    }

    // Validate chapter structure and ordering
    let previousOrder = -1;
    for (let i = 0; i < chapters.length; i++) {
      const chapter = chapters[i];

      if (!chapter.title || chapter.title.trim().length === 0) {
        errors.push(
          VALIDATION_ERRORS.CHAPTER_TITLE_REQUIRED.replace("%s", String(i + 1)),
        );
      }

      if (chapter.displayOrder <= previousOrder) {
        errors.push(
          VALIDATION_ERRORS.CHAPTER_DISPLAY_ORDER_ISSUE.replace(
            "%s",
            String(i + 1),
          ),
        );
      }
      previousOrder = chapter.displayOrder;

      // Check for lessons
      if (chapter.lessons.length === 0) {
        errors.push(
          VALIDATION_ERRORS.CHAPTER_MUST_HAVE_LESSONS.replace(
            "%s",
            chapter.title,
          ).replace("%s", chapter.id),
        );
      }

      // Validate lessons within each chapter
      let lessonPreviousOrder = -1;
      for (let j = 0; j < chapter.lessons.length; j++) {
        const lesson = chapter.lessons[j];

        if (!lesson.title || lesson.title.trim().length === 0) {
          errors.push(
            VALIDATION_ERRORS.LESSON_TITLE_REQUIRED.replace(
              "%s",
              String(j + 1),
            ).replace("%s", chapter.title),
          );
        }

        if (lesson.displayOrder <= lessonPreviousOrder) {
          errors.push(
            VALIDATION_ERRORS.LESSON_DISPLAY_ORDER_ISSUE.replace(
              "%s",
              String(j + 1),
            ).replace("%s", chapter.title),
          );
        }
        lessonPreviousOrder = lesson.displayOrder;

        // Validate lesson content
        if (lesson.contentType === ContentType.VIDEO && !lesson.mediaAssetId) {
          errors.push(
            VALIDATION_ERRORS.VIDEO_LESSON_NEEDS_MEDIA.replace(
              "%s",
              lesson.title,
            ).replace("%s", chapter.title),
          );
        } else if (
          lesson.contentType === ContentType.VIDEO &&
          lesson.mediaAssetId
        ) {
          if (!lesson.mediaAsset) {
            errors.push(
              VALIDATION_ERRORS.MEDIA_ASSET_NOT_FOUND.replace(
                "%s",
                lesson.mediaAssetId,
              ).replace("%s", lesson.title),
            );
          } else if (lesson.mediaAsset.status !== AssetStatus.READY) {
            errors.push(
              VALIDATION_ERRORS.MEDIA_ASSET_NOT_READY.replace(
                "%s",
                lesson.title,
              ),
            );
          }
        }
      }
    }

    // Total lesson count check
    const totalLessons = chapters.reduce(
      (count, chapter) => count + chapter.lessons.length,
      0,
    );

    if (totalLessons < VALIDATION_THRESHOLDS.MIN_LESSONS) {
      errors.push(VALIDATION_ERRORS.NOT_ENOUGH_LESSONS);
    }
  }
}
