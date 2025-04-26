import { AppConfigService } from "@/core/config/config.service";
import { ERROR_MESSAGES } from "@/features/assets/constants";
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
    // Fetch course basic info
    const course = await this.prisma.course.findUnique({
      where: { slug },
      select: {
        id: true,
        status: true,
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with slug ${slug} not found`);
    }

    // Check if course is published
    if (course.status !== PublishStatus.PUBLISHED) {
      // Only allow admin users to access unpublished courses
      if (!userId) {
        throw new ForbiddenException(
          `Course with slug ${slug} is not published`,
        );
      }

      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });

      if (!user || user.role !== UserRole.ADMIN) {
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
        },
        include: {
          lessonProgress: true,
        },
      });
    }

    // Fetch chapters and lessons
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
    const chaptersWithAccessControl: ChapterSummary[] = chapters.map(
      (chapter) => ({
        id: chapter.id,
        title: chapter.title,
        displayOrder: chapter.displayOrder,
        description: chapter.description,
        lessons: chapter.lessons.map((lesson) => {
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
        }),
      }),
    );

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
  async getLessonDetails(
    lessonId: string,
    userId?: string,
  ): Promise<LessonDetails> {
    // Fetch lesson data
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
      throw new NotFoundException("Lesson not found");
    }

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
          status: EnrollmentStatus.ACTIVE,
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
        status: EnrollmentStatus.ACTIVE,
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
  async updateLessonProgress(
    lessonId: string,
    userId: string,
    data: UpdateLessonProgressRequest,
  ): Promise<UpdateLessonProgressResponse> {
    // Find the lesson and its course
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

    const courseId = lesson.chapter.courseId;

    // Check if user is enrolled in the course
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId,
        courseId,
        status: EnrollmentStatus.ACTIVE,
      },
    });

    if (!enrollment) {
      throw new UnauthorizedException("User is not enrolled in this course");
    }

    // Update or create lesson progress
    const progress = await this.prisma.lessonProgress.upsert({
      where: {
        enrollmentId_lessonId: {
          enrollmentId: enrollment.id,
          lessonId,
        },
      },
      update: {
        ...(data.isCompleted !== undefined && {
          isCompleted: data.isCompleted,
        }),
        ...(data.lastPositionSeconds !== undefined && {
          lastPositionSeconds: data.lastPositionSeconds,
        }),
        ...(data.progressPercentage !== undefined && {
          progressPercentage: data.progressPercentage,
        }),
        ...(data.timeSpentSeconds !== undefined && {
          timeSpentSeconds: { increment: data.timeSpentSeconds },
        }),
        ...(data.watchedSeconds !== undefined && {
          watchedSeconds: { increment: data.watchedSeconds },
        }),
        ...(data.isCompleted && { completedAt: new Date() }),
      },
      create: {
        enrollmentId: enrollment.id,
        lessonId,
        userId,
        isCompleted: data.isCompleted ?? false,
        lastPositionSeconds: data.lastPositionSeconds || 0,
        progressPercentage: data.progressPercentage || 0,
        timeSpentSeconds: data.timeSpentSeconds || 0,
        watchedSeconds: data.watchedSeconds || 0,
        ...(data.isCompleted && { completedAt: new Date() }),
      },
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
  private async determineAccessStatus(
    courseId: string,
    userId?: string,
  ): Promise<CourseAccessStatus> {
    if (!userId) {
      return CourseAccessStatus.NOT_ENROLLED;
    }

    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId,
        courseId,
        status: EnrollmentStatus.ACTIVE,
      },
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
  private async updateEnrollmentProgress(enrollmentId: string): Promise<void> {
    // Get enrollment with course and lesson progress
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      select: {
        id: true,
        courseId: true,
        completedAt: true,
        lessonProgress: {
          select: {
            lessonId: true,
            isCompleted: true,
          },
        },
      },
    });

    if (!enrollment) return;

    // Get total lesson count for the course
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

    // Update enrollment
    await this.prisma.enrollment.update({
      where: { id: enrollmentId },
      data: {
        progressPercentage,
        lastAccessedAt: new Date(),
        ...(isCompleted && !enrollment.completedAt
          ? { completedAt: new Date() }
          : {}),
      },
    });
  }
}
