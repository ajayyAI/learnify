import { AppConfigService } from "@/core/config/config.service";
import { ERROR_MESSAGES } from "@/features/assets/constants";
import { CertificateService } from "@/features/certificate/certificate.service";
import { getThumbnailUrl } from "@/infrastructure/assets/asset-url.utils";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import {
  ContentType,
  Enrollment,
  EnrollmentStatus,
  LessonProgress,
  PublishStatus,
  UserRole,
} from "@prisma/client";
import {
  ChapterSummary,
  CourseAccessStatus,
  CourseDetails,
  CourseMetadata,
  CourseStructure,
  LessonAccessStatus,
  LessonDetails,
  UpdateLessonProgressRequest,
  UpdateLessonProgressResponse,
  UserProgress,
} from "../interfaces/watching.interface";

@Injectable()
export class CourseWatchingService {
  private readonly logger = new Logger(CourseWatchingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: AppConfigService,
    private readonly certificateService: CertificateService,
  ) {}

  /**
   * Get course metadata - lightweight course information
   * @param slug - Course slug
   * @param userId - User ID (optional)
   * @returns Basic course information
   */
  async getCourseMetadata(
    slug: string,
    userId?: string,
  ): Promise<CourseMetadata> {
    // Fetch minimal course data
    const course = await this.prisma.course.findUnique({
      where: { slug, deletedAt: null },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        thumbnail: {
          select: {
            id: true,
            objectKey: true,
          },
        },
      },
    });

    if (!course) {
      this.logger.warn(ERROR_MESSAGES.ENTITY_NOT_FOUND, slug);
      throw new NotFoundException(
        ERROR_MESSAGES.ENTITY_NOT_FOUND.replace("%s", slug),
      );
    }

    // Check if course is published
    if (course.status !== PublishStatus.PUBLISHED) {
      throw new NotFoundException("Course not found");
    }

    // Process thumbnail URL
    let thumbnailUrl: string | undefined;
    if (course.thumbnail) {
      thumbnailUrl = getThumbnailUrl(course.thumbnail, this.configService);
    }

    // Check user enrollment and access status
    const accessStatus = await this.determineAccessStatus(course.id, userId);

    return {
      id: course.id,
      title: course.title,
      slug: course.slug,
      status: course.status,
      thumbnailUrl,
      accessStatus,
    };
  }

  /**
   * Get detailed course information
   * @param slug - Course slug
   * @param userId - User ID (optional)
   * @returns Comprehensive course information
   */
  async getCourseDetails(
    slug: string,
    _userId?: string,
  ): Promise<CourseDetails> {
    // Fetch detailed course data
    const course = await this.prisma.course.findUnique({
      where: { slug, deletedAt: null },
      select: {
        id: true,
        title: true,
        subtitle: true,
        description: true,
        slug: true,
        status: true,
        price: true,
        salePrice: true,
        language: true,
        level: true,
        durationSeconds: true,
        averageRating: true,
        reviewCount: true,
        enrollmentCount: true,
        lastContentUpdateAt: true,
        learningObjectives: true,
        prerequisites: true,
        lessonCount: true,
        salePriceEndDate: true,
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        thumbnail: {
          select: {
            id: true,
            objectKey: true,
          },
        },
        promoVideo: {
          select: {
            id: true,
            muxPlaybackId: true,
          },
        },
        instructors: {
          select: {
            instructor: {
              select: {
                id: true,
                name: true,
                image: true,
                headline: true,
                bio: true,
              },
            },
          },
        },
      },
    });

    if (!course) {
      this.logger.warn(ERROR_MESSAGES.ENTITY_NOT_FOUND, slug);
      throw new NotFoundException(
        ERROR_MESSAGES.ENTITY_NOT_FOUND.replace("%s", slug),
      );
    }

    // Check if course is published
    if (course.status !== PublishStatus.PUBLISHED) {
      throw new NotFoundException("Course not found");
    }

    // Process thumbnail URL
    let thumbnailUrl: string | undefined;
    if (course.thumbnail) {
      thumbnailUrl = getThumbnailUrl(course.thumbnail, this.configService);
    }

    // Get counts directly from the database for better performance
    const [chapterCount, videoLessonData, documentLessonCount] =
      await Promise.all([
        // Count chapters
        this.prisma.courseChapter.count({
          where: { courseId: course.id },
        }),

        // Get video lesson count and total duration in one query
        this.prisma.lesson.aggregate({
          where: {
            chapter: { courseId: course.id },
            contentType: ContentType.VIDEO,
          },
          _count: true,
          _sum: {
            durationSeconds: true,
          },
        }),

        // Count document lessons
        this.prisma.lesson.count({
          where: {
            chapter: { courseId: course.id },
            contentType: ContentType.DOCUMENT,
          },
        }),
      ]);

    return {
      id: course.id,
      title: course.title,
      subtitle: course.subtitle,
      description: course.description,
      slug: course.slug,
      status: course.status,
      price: course.price.toString(),
      salePrice: course.salePrice?.toString() || null,
      language: course.language,
      level: course.level,
      durationSeconds: course.durationSeconds,
      averageRating: course.averageRating,
      reviewCount: course.reviewCount,
      enrollmentCount: course.enrollmentCount,
      instructors: course.instructors.map((instructor) => ({
        instructor: {
          id: instructor.instructor.id,
          name: instructor.instructor.name,
          image: instructor.instructor.image,
          bio: instructor.instructor.bio,
          headline: instructor.instructor.headline,
        },
      })),
      lastContentUpdateAt: course.lastContentUpdateAt?.toISOString() || null,
      learningObjectives: course.learningObjectives || [],
      prerequisites: course.prerequisites || [],
      lessonCount: course.lessonCount,
      salePriceEndDate: course.salePriceEndDate?.toISOString() || null,
      category: course.category,
      thumbnailUrl,
      promoVideo: course.promoVideo,
      chapterCount,
      videoLessonCount: videoLessonData._count || 0,
      documentLessonCount,
      totalVideoSeconds: videoLessonData._sum?.durationSeconds || 0,
    };
  }

  /**
   * Get course structure (chapters and lessons)
   * @param slug Course slug
   * @param userId User ID (optional)
   * @returns Course structure with chapters and lesson summaries
   */
  async getCourseStructure(
    slug: string,
    userId?: string,
  ): Promise<CourseStructure> {
    // Fetch course basic info with optimized select
    const course = await this.prisma.course.findUnique({
      where: { slug },
      select: {
        id: true,
        status: true,
      },
    });

    if (!course) {
      this.logger.warn(`Course with slug ${slug} not found`);
      throw new NotFoundException(`Course with slug ${slug} not found`);
    }

    // Check if course is published
    if (course.status !== PublishStatus.PUBLISHED) {
      // Only allow admin users to access unpublished courses
      if (!userId) {
        this.logger.debug(
          `Unauthorized access attempt to unpublished course ${slug}`,
        );
        throw new ForbiddenException(
          `Course with slug ${slug} is not published`,
        );
      }

      // Optimize query to only select the role field
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });

      if (!user || user.role !== UserRole.ADMIN) {
        this.logger.debug(
          `Non-admin user ${userId} attempted to access unpublished course ${slug}`,
        );
        throw new ForbiddenException(
          `Course with slug ${slug} is not published`,
        );
      }
    }

    // Determine access status
    const accessStatus = await this.determineAccessStatus(course.id, userId);
    const isEnrolled = accessStatus === CourseAccessStatus.ENROLLED;

    // Fetch enrollment data if user is enrolled
    let rawEnrollment:
      | (Enrollment & { lessonProgress: LessonProgress[] })
      | null = null;

    if (userId && isEnrolled) {
      rawEnrollment = await this.prisma.enrollment.findFirst({
        where: {
          userId,
          courseId: course.id,
          status: {
            in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.COMPLETED],
          },
        },
        include: {
          lessonProgress: true,
        },
      });
    }

    const chapters = await this.prisma.courseChapter.findMany({
      where: {
        courseId: course.id,
      },
      orderBy: {
        displayOrder: "asc",
      },
      select: {
        id: true,
        title: true,
        displayOrder: true,
        description: true,
        lessons: {
          where: {
            ...(userId && course.status === PublishStatus.PUBLISHED
              ? { status: PublishStatus.PUBLISHED }
              : {}),
          },
          orderBy: {
            displayOrder: "asc",
          },
          select: {
            id: true,
            title: true,
            displayOrder: true,
            durationSeconds: true,
            isFreePreview: true,
            contentType: true,
            status: true,
            resources: isEnrolled
              ? {
                  select: {
                    id: true,
                    title: true,
                    resourceType: true,
                    assetId: true,
                    externalUrl: true,
                  },
                }
              : undefined,
          },
        },
      },
    });

    // Process chapters and lessons with access control
    // Filter out chapters with no published lessons for non-admin users
    const chaptersWithAccessControl: ChapterSummary[] = chapters
      .map((chapter) => {
        // Process lessons with access control
        const processedLessons = chapter.lessons.map((lesson) => {
          const lessonAccessStatus = this.determineLessonAccessStatus(
            lesson.isFreePreview,
            accessStatus,
          );

          const lessonProgress =
            userId && rawEnrollment
              ? rawEnrollment.lessonProgress.find(
                  (p) => p.lessonId === lesson.id,
                )
              : undefined;

          // Only include resources for enrolled users or free preview lessons
          const shouldIncludeResources =
            accessStatus === CourseAccessStatus.ENROLLED ||
            (lesson.isFreePreview &&
              lessonAccessStatus === LessonAccessStatus.PREVIEW_ACCESS);

          return {
            id: lesson.id,
            title: lesson.title,
            displayOrder: lesson.displayOrder,
            durationSeconds: lesson.durationSeconds,
            isFreePreview: lesson.isFreePreview,
            contentType: lesson.contentType,
            accessStatus: lessonAccessStatus,
            isLocked: lessonAccessStatus === LessonAccessStatus.LOCKED,
            resources: shouldIncludeResources ? lesson.resources : [],
            progress: lessonProgress
              ? {
                  isCompleted: lessonProgress.isCompleted,
                  progressPercentage: lessonProgress.progressPercentage,
                }
              : undefined,
          };
        });

        return {
          id: chapter.id,
          title: chapter.title,
          displayOrder: chapter.displayOrder,
          description: chapter.description,
          lessons: processedLessons,
        };
      })
      // Filter out chapters with no lessons for non-admin users
      .filter((chapter) => {
        // Always show chapters with lessons
        if (chapter.lessons.length > 0) {
          return true;
        }

        // If no lessons, only show to admin users
        return false;
      });

    return {
      courseId: course.id,
      accessStatus,
      chapters: chaptersWithAccessControl,
    };
  }

  /**
   * Get detailed lesson information
   * @param lessonId - Lesson ID
   * @param userId - User ID (optional)
   * @returns Detailed lesson information
   */
  /**
   * Get detailed lesson information with optimized queries
   * @param lessonId - Lesson ID
   * @param userId - User ID (optional)
   * @returns Detailed lesson information
   */
  async getLessonDetails(
    lessonId: string,
    userId?: string,
  ): Promise<LessonDetails> {
    try {
      const lesson = await this.prisma.lesson.findUnique({
        where: { id: lessonId },
        select: {
          id: true,
          title: true,
          displayOrder: true,
          durationSeconds: true,
          isFreePreview: true,
          contentType: true,
          mediaAssetId: true,
          mediaAsset: {
            select: {
              id: true,
              muxPlaybackId: true,
              status: true,
            },
          },
          content: true,
          resources: {
            select: {
              id: true,
              assetId: true,
              externalUrl: true,
              resourceType: true,
              title: true,
            },
          },
          chapter: {
            select: {
              courseId: true,
            },
          },
        },
      });

      if (!lesson) {
        this.logger.warn(`Lesson not found: ${lessonId}`);
        throw new NotFoundException("Lesson not found");
      }

      return this.processLessonDetails(lesson, userId);
    } catch (error) {
      this.logger.error(
        `Error fetching lesson details for ${lessonId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Process lesson details and apply access control
   * Extracted to a separate method for better code organization
   * @param lesson - Raw lesson data
   * @param userId - User ID (optional)
   * @returns Processed lesson details
   */
  private async processLessonDetails(
    lesson: {
      id: string;
      title: string;
      displayOrder: number;
      durationSeconds: number | null;
      isFreePreview: boolean;
      contentType: ContentType;
      mediaAssetId: string | null;
      mediaAsset: { id: string; muxPlaybackId: string; status: string } | null;
      content: unknown;
      resources: Array<{
        id: string;
        assetId: string | null;
        externalUrl: string | null;
        resourceType: string;
        title: string;
      }>;
      chapter: { courseId: string };
    },
    userId?: string,
  ): Promise<LessonDetails> {
    const courseId = lesson.chapter.courseId;

    // Check user enrollment and access status
    const accessStatus = await this.determineAccessStatus(courseId, userId);
    const isEnrolled = accessStatus === CourseAccessStatus.ENROLLED;
    const lessonAccessStatus = this.determineLessonAccessStatus(
      lesson.isFreePreview,
      accessStatus,
    );
    const isLocked = lessonAccessStatus === LessonAccessStatus.LOCKED;

    // Get user progress if enrolled
    let lessonProgress: LessonProgress | undefined;

    if (userId && isEnrolled) {
      const enrollment = await this.prisma.enrollment.findFirst({
        where: {
          userId,
          courseId,
          status: {
            in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.COMPLETED],
          },
        },
        select: {
          id: true,
        },
      });

      if (enrollment) {
        lessonProgress = await this.prisma.lessonProgress.findUnique({
          where: {
            enrollmentId_lessonId: {
              enrollmentId: enrollment.id,
              lessonId: lesson.id,
            },
          },
        });
      }
    }

    // Determine if resources should be included
    const shouldIncludeResources =
      accessStatus === CourseAccessStatus.ENROLLED ||
      (lesson.isFreePreview &&
        lessonAccessStatus === LessonAccessStatus.PREVIEW_ACCESS);

    // Process content based on content type and access
    // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    let content: any = null;
    if (lesson.contentType === ContentType.DOCUMENT && lesson.content) {
      // Only include content for document type if user has access
      if (shouldIncludeResources) {
        content = lesson.content;
      }
    }

    return {
      id: lesson.id,
      title: lesson.title,
      displayOrder: lesson.displayOrder,
      durationSeconds: lesson.durationSeconds,
      isFreePreview: lesson.isFreePreview,
      contentType: lesson.contentType,
      mediaAsset: lesson.mediaAsset,
      content,
      resources: shouldIncludeResources ? lesson.resources : [],
      accessStatus: lessonAccessStatus,
      isLocked,
      progress: lessonProgress
        ? {
            isCompleted: lessonProgress.isCompleted,
            lastPosition: lessonProgress.lastPositionSeconds,
            progressPercentage: lessonProgress.progressPercentage,
            progressUpdatedAt: lessonProgress.updatedAt.toISOString(),
            timeSpentSeconds: lessonProgress.timeSpentSeconds,
            watchedSeconds: lessonProgress.watchedSeconds,
          }
        : undefined,
    };
  }

  /**
   * Get user progress for a course
   * @param courseId - Course ID
   * @param userId - User ID
   * @returns User progress information
   */
  async getUserProgress(
    courseId: string,
    userId: string,
  ): Promise<UserProgress> {
    // Check if user is enrolled in the course
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId,
        courseId,
        status: {
          in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.COMPLETED],
        },
      },
      select: {
        id: true,
        progressPercentage: true,
        lastLessonId: true,
        enrolledAt: true,
        completedAt: true,
        expiresAt: true,
        lastAccessedAt: true,
        lessonProgress: {
          select: {
            isCompleted: true,
          },
        },
      },
    });

    if (!enrollment) {
      throw new NotFoundException("User is not enrolled in this course");
    }

    // Get total lesson count for the course
    const totalLessons = await this.prisma.lesson.count({
      where: {
        chapter: {
          courseId,
        },
        status: PublishStatus.PUBLISHED,
      },
    });

    // Calculate completed lessons
    const completedLessons = enrollment.lessonProgress.filter(
      (progress) => progress.isCompleted,
    ).length;

    return {
      enrollmentId: enrollment.id,
      courseId,
      completedLessons,
      totalLessons,
      progressPercentage: enrollment.progressPercentage,
      lastAccessedAt: enrollment.lastAccessedAt.toISOString(),
      lastLessonId: enrollment.lastLessonId,
      enrolledAt: enrollment.enrolledAt.toISOString(),
      completedAt: enrollment.completedAt?.toISOString() || null,
      expiresAt: enrollment.expiresAt?.toISOString() || null,
    };
  }

  /**
   * Update lesson progress
   * @param lessonId - Lesson ID
   * @param userId - User ID
   * @param data - Progress data
   * @returns Updated progress
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  async updateLessonProgress(
    lessonId: string,
    userId: string,
    data: UpdateLessonProgressRequest,
  ): Promise<UpdateLessonProgressResponse> {
    // Find the lesson and its course
    let courseId: string;

    try {
      // This query is optimized to only select the fields we need
      const lesson = await this.prisma.lesson.findUnique({
        where: { id: lessonId },
        select: {
          id: true,
          chapter: {
            select: {
              courseId: true,
            },
          },
        },
      });

      if (!lesson) {
        throw new NotFoundException("Lesson not found");
      }

      courseId = lesson.chapter.courseId;
    } catch (error) {
      this.logger.error(`Error finding lesson ${lessonId}: ${error.message}`);
      throw error;
    }

    // Check if user is enrolled in the course
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId,
        courseId,
        status: {
          in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.COMPLETED],
        },
      },
    });

    if (!enrollment) {
      throw new UnauthorizedException("User is not enrolled in this course");
    }

    // Prepare update data to avoid unnecessary field updates
    const updateData: Record<string, unknown> = {};

    if (data.isCompleted !== undefined) {
      updateData.isCompleted = data.isCompleted;
      if (data.isCompleted) {
        updateData.completedAt = new Date();
      }
    }

    if (data.lastPositionSeconds !== undefined) {
      updateData.lastPositionSeconds = data.lastPositionSeconds;
    }

    if (data.progressPercentage !== undefined) {
      updateData.progressPercentage = data.progressPercentage;
    }

    if (data.timeSpentSeconds !== undefined) {
      updateData.timeSpentSeconds = { increment: data.timeSpentSeconds };
    }

    if (data.watchedSeconds !== undefined) {
      updateData.watchedSeconds = { increment: data.watchedSeconds };
    }

    // Create data with defaults for new records
    const createData = {
      enrollmentId: enrollment.id,
      lessonId,
      userId,
      isCompleted: data.isCompleted ?? false,
      lastPositionSeconds: data.lastPositionSeconds || 0,
      progressPercentage: data.progressPercentage || 0,
      timeSpentSeconds: data.timeSpentSeconds || 0,
      watchedSeconds: data.watchedSeconds || 0,
      ...(data.isCompleted ? { completedAt: new Date() } : {}),
    };

    // Update or create lesson progress with optimized data
    const progress = await this.prisma.lessonProgress.upsert({
      where: {
        enrollmentId_lessonId: {
          enrollmentId: enrollment.id,
          lessonId,
        },
      },
      update: updateData,
      create: createData,
      select: {
        id: true,
        isCompleted: true,
        progressPercentage: true,
        lastPositionSeconds: true,
        timeSpentSeconds: true,
        watchedSeconds: true,
        updatedAt: true,
        completedAt: true,
      },
    });

    // Update enrollment progress
    await this.updateEnrollmentProgress(enrollment.id);

    return {
      id: progress.id,
      isCompleted: progress.isCompleted,
      progressPercentage: progress.progressPercentage,
      lastPositionSeconds: progress.lastPositionSeconds,
      timeSpentSeconds: progress.timeSpentSeconds,
      watchedSeconds: progress.watchedSeconds,
      updatedAt: progress.updatedAt.toISOString(),
      completedAt: progress.completedAt?.toISOString() || null,
    };
  }

  /**
   * Determine course access status based on user enrollment
   * @param courseId - Course ID
   * @param userId - User ID (optional)
   * @returns Access status
   */
  async determineAccessStatus(
    courseId: string,
    userId?: string,
  ): Promise<CourseAccessStatus> {
    if (!userId) {
      return CourseAccessStatus.NOT_ENROLLED;
    }

    // Optimize query to only select id field since we only need to check existence
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId,
        courseId,
        status: {
          in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.COMPLETED],
        },
      },
      select: { id: true },
    });

    return enrollment
      ? CourseAccessStatus.ENROLLED
      : CourseAccessStatus.NOT_ENROLLED;
  }

  /**
   * Determine lesson access status based on preview flag and enrollment status
   * @param isFreePreview - Whether lesson is free preview
   * @param courseAccessStatus - Course access status
   * @returns Lesson access status
   */
  private determineLessonAccessStatus(
    isFreePreview: boolean,
    courseAccessStatus: CourseAccessStatus,
  ): LessonAccessStatus {
    if (courseAccessStatus === CourseAccessStatus.ENROLLED) {
      return LessonAccessStatus.FULL_ACCESS;
    }

    return isFreePreview
      ? LessonAccessStatus.PREVIEW_ACCESS
      : LessonAccessStatus.LOCKED;
  }

  /**
   * Update enrollment progress based on lesson progress
   * @param enrollmentId - Enrollment ID
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  private async updateEnrollmentProgress(enrollmentId: string): Promise<void> {
    // Get enrollment with course and lesson progress in a single query
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      select: {
        id: true,
        courseId: true,
        userId: true,
        status: true,
        completedAt: true,
        lessonProgress: {
          select: {
            lessonId: true,
            isCompleted: true,
          },
        },
      },
    });

    if (!enrollment) {
      this.logger.warn(`Enrollment not found for id: ${enrollmentId}`);
      return;
    }

    // Get total lesson count for the course
    // Only count published lessons to ensure accurate progress calculation
    const totalLessons = await this.prisma.lesson.count({
      where: {
        chapter: {
          courseId: enrollment.courseId,
        },
        status: PublishStatus.PUBLISHED,
      },
    });

    if (totalLessons === 0) return;

    // Calculate progress percentage
    const completedLessons = enrollment.lessonProgress.filter(
      (progress) => progress.isCompleted,
    ).length;

    const progressPercentage = Math.round(
      (completedLessons / totalLessons) * 100,
    );

    // Determine if course is completed
    const isCompleted = progressPercentage === 100;
    const wasAlreadyCompleted = enrollment.completedAt !== null;
    const shouldMarkAsCompleted = isCompleted && !wasAlreadyCompleted;

    // Check if we have a certificate for this enrollment
    // Use findUnique with the proper unique constraint if possible for better performance
    // If there's no unique constraint on enrollmentId, findFirst is fine
    const certificate = await this.prisma.certificate.findFirst({
      where: { enrollmentId: enrollment.id },
      select: { id: true },
    });

    const hasCertificate = !!certificate;

    // Handle case where a course was previously completed but new lessons were added
    // or user unchecked some lessons - but ONLY if no certificate was issued
    const shouldReactivate =
      wasAlreadyCompleted && !isCompleted && !hasCertificate;

    // If there's a certificate, we'll track the new progress percentage but won't change completion status
    const statusUpdate = hasCertificate
      ? {} // Don't change status if certificate exists
      : {
          status: isCompleted
            ? EnrollmentStatus.COMPLETED
            : EnrollmentStatus.ACTIVE,
        };

    const completedAtUpdate = hasCertificate
      ? {} // Don't change completedAt if certificate exists
      : shouldMarkAsCompleted
        ? { completedAt: new Date() }
        : shouldReactivate
          ? { completedAt: null }
          : {};

    // Prepare update data - only include fields that need to be updated
    const updateData = {
      progressPercentage,
      lastAccessedAt: new Date(),
      ...statusUpdate,
      ...completedAtUpdate,
    };

    // Update enrollment with optimized data
    await this.prisma.enrollment.update({
      where: { id: enrollmentId },
      data: updateData,
    });

    // Add a log entry if we're preserving completion status due to certificate
    if (wasAlreadyCompleted && !isCompleted && hasCertificate) {
      this.logger.log(
        `Preserving COMPLETED status for enrollment ${enrollmentId} despite progress change because certificate exists`,
      );
    }

    // If course is newly completed, check if certificate exists and issue one if not
    if (shouldMarkAsCompleted) {
      await this.checkAndIssueCertificate(enrollmentId);
    }
  }

  /**
   * Check if a certificate should be issued and issue it if needed
   * @param enrollmentId - Enrollment ID
   */
  /**
   * Check if a certificate should be issued and issue it if needed
   * Uses a try-catch to prevent certificate errors from affecting the enrollment update process
   * @param enrollmentId - Enrollment ID
   */
  private async checkAndIssueCertificate(enrollmentId: string): Promise<void> {
    try {
      // First check if a certificate already exists to avoid unnecessary processing
      const existingCertificate = await this.prisma.certificate.findFirst({
        where: { enrollmentId },
        select: { id: true },
      });

      if (existingCertificate) {
        this.logger.debug(
          `Certificate already exists for enrollment ${enrollmentId}`,
        );
        return;
      }

      // Use the certificate service to issue the certificate
      // This avoids duplicating logic and ensures consistent certificate generation
      await this.certificateService.checkAndIssueCertificate(enrollmentId);
      this.logger.log(
        `Certificate check completed for enrollment ${enrollmentId}`,
      );
    } catch (error) {
      this.logger.error(
        `Error checking/issuing certificate for enrollment ${enrollmentId}: ${error.message}`,
        error.stack,
      );
      // Don't throw the error to prevent it from affecting the enrollment update process
    }
  }
}
