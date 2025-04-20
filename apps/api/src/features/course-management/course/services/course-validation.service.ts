import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger } from "@nestjs/common";
import {
  AssetStatus,
  ContentType,
  Course,
  CourseLevel,
  InstructorRole,
  InstructorStatus,
  PaymentStatus,
  PublishStatus,
  User,
} from "@prisma/client";
import { validateLessonDocumentContent } from "../../lesson/utils/lesson.utils";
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

    // === INSTRUCTOR VALIDATION ===
    await this.validateInstructors(course.id, errors);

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

    // Validate level if provided
    if (updateData.level) {
      if (!Object.values(CourseLevel).includes(updateData.level)) {
        errors.push(VALIDATION_ERRORS.LEVEL_REQUIRED);
      }
    }

    // Validate learning objectives if provided
    if (updateData.learningObjectives) {
      if (updateData.learningObjectives.length === 0) {
        errors.push(VALIDATION_ERRORS.LEARNING_OBJECTIVES_REQUIRED);
      } else if (
        updateData.learningObjectives.length <
        VALIDATION_THRESHOLDS.MIN_LEARNING_OBJECTIVES
      ) {
        errors.push(VALIDATION_ERRORS.NOT_ENOUGH_LEARNING_OBJECTIVES);
      } else {
        for (let i = 0; i < updateData.learningObjectives.length; i++) {
          const objective = updateData.learningObjectives[i];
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
   * Validates course instructors
   * @param courseId - Course ID
   * @param errors - Array to add errors to
   * @private
   */
  private async validateInstructors(
    courseId: string,
    errors: string[],
  ): Promise<void> {
    // Get all instructors for the course
    const instructors = await this.prisma.courseInstructor.findMany({
      where: {
        courseId,
        status: InstructorStatus.ACCEPTED,
      },
      include: {
        instructor: true,
      },
    });

    // Check if there's at least one instructor
    if (instructors.length === 0) {
      errors.push("Course must have at least one instructor");
      return;
    }

    // Check if there's a lead instructor
    const hasLeadInstructor = instructors.some(
      (instructor) => instructor.role === InstructorRole.LEAD,
    );

    if (!hasLeadInstructor) {
      errors.push("Course must have a lead instructor");
    }

    // Validate each instructor's profile
    for (const instructorRecord of instructors) {
      const instructor = instructorRecord.instructor;
      this.validateInstructorProfile(instructor, errors);
    }
  }

  /**
   * Validates an instructor's profile
   * @param instructor - Instructor user
   * @param errors - Array to add errors to
   * @private
   */
  private validateInstructorProfile(instructor: User, errors: string[]): void {
    // Check for headline
    if (!instructor.headline || instructor.headline.trim().length === 0) {
      errors.push(`Instructor '${instructor.name}' must have a headline`);
    } else if (
      instructor.headline.trim().length < VALIDATION_THRESHOLDS.MIN_TITLE_LENGTH
    ) {
      errors.push(`Instructor '${instructor.name}' headline is too short`);
    }

    // Check for bio
    if (!instructor.bio || instructor.bio.trim().length === 0) {
      errors.push(`Instructor '${instructor.name}' must have a bio`);
    } else if (
      instructor.bio.trim().length <
      VALIDATION_THRESHOLDS.MIN_DESCRIPTION_LENGTH
    ) {
      errors.push(`Instructor '${instructor.name}' bio is too short`);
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

        if (course.salePriceEndDate) {
          const now = new Date();
          if (course.salePriceEndDate <= now) {
            errors.push(VALIDATION_ERRORS.SALE_END_DATE_MUST_BE_FUTURE);
          }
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
          orderBy: { displayOrder: "asc" },
        },
      },
      orderBy: { displayOrder: "asc" },
    });

    if (chapters.length === 0) {
      errors.push(VALIDATION_ERRORS.CHAPTERS_REQUIRED);
    } else if (chapters.length < VALIDATION_THRESHOLDS.MIN_CHAPTERS) {
      errors.push(VALIDATION_ERRORS.NOT_ENOUGH_CHAPTERS);
    }

    // Validate chapters
    errors.push(...this.validateDisplayOrder(chapters, "chapter"));

    // Validate lessons in each chapter
    for (const chapter of chapters) {
      // Check for lessons
      if (chapter.lessons.length === 0) {
        errors.push(
          VALIDATION_ERRORS.CHAPTER_MUST_HAVE_LESSONS.replace(
            "%s",
            chapter.title || "",
          ).replace("%s", chapter.id),
        );
        continue;
      }

      // Validate lesson display orders
      errors.push(
        ...this.validateDisplayOrder(chapter.lessons, "lesson", chapter.title),
      );

      // Validate lesson content
      for (const lesson of chapter.lessons) {
        // Validate document content if applicable
        if (lesson.contentType === ContentType.DOCUMENT && lesson.content) {
          try {
            // Use the existing utility function from lesson.utils
            validateLessonDocumentContent(
              lesson.content,
              course.status === PublishStatus.DRAFT,
            );

            // Additional validation for content body if needed
            const content = lesson.content as { body: string };
            if (
              content.body.trim().length <
              VALIDATION_THRESHOLDS.MIN_DESCRIPTION_LENGTH
            ) {
              errors.push(
                `Document content for lesson '${lesson.title || ""}' in Chapter '${chapter.title || ""}' is too short`,
              );
            }
          } catch (error) {
            errors.push(
              `Invalid document content for lesson '${lesson.title || ""}': ${error instanceof Error ? error.message : "Unknown error"}`,
            );
          }
        }

        // Validate video content
        if (lesson.contentType === ContentType.VIDEO && !lesson.mediaAssetId) {
          errors.push(
            VALIDATION_ERRORS.VIDEO_LESSON_NEEDS_MEDIA.replace(
              "%s",
              lesson.title || "",
            ).replace("%s", chapter.title || ""),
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
              ).replace("%s", lesson.title || ""),
            );
          } else if (lesson.mediaAsset.status !== AssetStatus.READY) {
            errors.push(
              VALIDATION_ERRORS.MEDIA_ASSET_NOT_READY.replace(
                "%s",
                lesson.title || "",
              ),
            );
          } else if (lesson.mediaAsset.type !== "VIDEO") {
            errors.push(
              `Lesson '${lesson.title || ""}' media must be a video file`,
            );
          } else if (!lesson.mediaAsset.muxPlaybackId) {
            errors.push(
              `Video for lesson '${lesson.title || ""}' is not properly processed`,
            );
          } else if (!lesson.durationSeconds && lesson.mediaAsset.duration) {
            // If lesson doesn't have duration but the asset does, suggest updating it
            this.logger.warn(
              `Lesson '${lesson.title}' is missing duration but asset has duration of ${lesson.mediaAsset.duration} seconds`,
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

  /**
   * Validates display order of chapters and lessons
   * @param items - Array of items with displayOrder and title properties
   * @param itemType - Type of item ("chapter" or "lesson")
   * @param parentName - Name of parent resource
   * @private
   */
  private validateDisplayOrder = <
    T extends { displayOrder: number; title?: string },
  >(
    items: T[],
    itemType: "chapter" | "lesson",
    parentName?: string,
  ): string[] => {
    const validationErrors: string[] = [];
    const orderMap = new Map<number, T>();

    // Check for duplicate or invalid display orders
    for (let i = 0; i < items.length; i++) {
      const item = items[i];

      // Check for empty title
      if (!item.title || item.title.trim().length === 0) {
        const errorKey =
          itemType === "chapter"
            ? VALIDATION_ERRORS.CHAPTER_TITLE_REQUIRED
            : VALIDATION_ERRORS.LESSON_TITLE_REQUIRED;

        validationErrors.push(
          errorKey.replace("%s", String(i + 1)).replace("%s", parentName || ""),
        );
      }

      // Check for duplicate display orders
      if (orderMap.has(item.displayOrder)) {
        const errorKey =
          itemType === "chapter"
            ? VALIDATION_ERRORS.CHAPTER_DISPLAY_ORDER_ISSUE
            : VALIDATION_ERRORS.LESSON_DISPLAY_ORDER_ISSUE;

        validationErrors.push(
          errorKey.replace("%s", String(i + 1)).replace("%s", parentName || ""),
        );
      } else {
        orderMap.set(item.displayOrder, item);
      }
    }

    return validationErrors;
  };

  // TODO: USE THIS TO SYNCHRONIZE LESSON DURATIONS WITH MEDIA ASSETS
  /**
   * Synchronizes lesson durations with their media assets
   * @param courseId - Course ID to synchronize
   * @returns Number of lessons updated
   */
  async syncLessonDurations(courseId: string): Promise<number> {
    this.logger.debug(`Synchronizing lesson durations for course ${courseId}`);

    // Find all video lessons with media assets that have duration
    const lessons = await this.prisma.lesson.findMany({
      where: {
        chapter: { courseId },
        contentType: ContentType.VIDEO,
        mediaAssetId: { not: null },
      },
      include: {
        mediaAsset: true,
      },
    });

    let updatedCount = 0;

    // Update lessons where duration doesn't match media asset duration
    for (const lesson of lessons) {
      if (
        lesson.mediaAsset?.duration &&
        lesson.mediaAsset.status === AssetStatus.READY &&
        lesson.durationSeconds !== lesson.mediaAsset.duration
      ) {
        await this.prisma.lesson.update({
          where: { id: lesson.id },
          data: { durationSeconds: lesson.mediaAsset.duration },
        });
        updatedCount++;
        this.logger.debug(
          `Updated lesson '${lesson.title}' duration from ${lesson.durationSeconds || 0} to ${lesson.mediaAsset.duration} seconds`,
        );
      }
    }

    // If any lessons were updated, recalculate course metrics
    if (updatedCount > 0) {
      const metrics = await this.calculateCourseMetrics(courseId);
      await this.prisma.course.update({
        where: { id: courseId },
        data: {
          durationSeconds: metrics.totalDurationSeconds,
          lessonCount: metrics.totalLessonCount,
        },
      });
      this.logger.debug(
        `Updated course ${courseId} metrics: ${metrics.totalLessonCount} lessons, ${metrics.totalDurationSeconds} seconds total duration`,
      );
    }

    return updatedCount;
  }
}
