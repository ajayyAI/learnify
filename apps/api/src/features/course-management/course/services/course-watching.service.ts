import { AppConfigService } from "@/core/config/config.service";
import { ERROR_MESSAGES } from "@/features/assets/constants";
import { getThumbnailUrl } from "@/infrastructure/assets/asset-url.utils";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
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
} from "@prisma/client";
import {
  ChapterWithAccessControl,
  CourseAccessStatus,
  CourseWatchingResponse,
  LessonAccessStatus,
  UpdateLessonProgressRequest,
  UpdateLessonProgressResponse,
  WatchingProgress,
} from "../interfaces";

interface RawLesson {
  id: string;
  title: string;
  displayOrder: number;
  durationSeconds: number | null;
  isFreePreview: boolean;
  contentType: ContentType;
  mediaAssetId: string | null;
  mediaAsset: {
    id: string;
    muxPlaybackId: string | null;
    status: string;
  } | null;
  resources: Array<{
    id: string;
    assetId: string | null;
    externalUrl: string | null;
    resourceType: string;
    title: string;
  }>;
}

interface RawChapter {
  id: string;
  title: string;
  displayOrder: number;
  lessons: RawLesson[];
}

@Injectable()
export class CourseWatchingService {
  private readonly logger = new Logger(CourseWatchingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: AppConfigService,
  ) {}

  /**
   * Get course data optimized for watching experience
   * @param slug - Course slug
   * @param userId - User ID (optional)
   * @returns Course data with access control and progress information
   */
  async getCourseForWatching(
    slug: string,
    userId?: string,
  ): Promise<CourseWatchingResponse> {
    // Fetch base course data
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
        chapters: {
          where: {
            lessons: {
              some: {
                status: PublishStatus.PUBLISHED,
              },
            },
          },
          orderBy: {
            displayOrder: "asc",
          },
          select: {
            id: true,
            title: true,
            displayOrder: true,
            lessons: {
              where: {
                status: PublishStatus.PUBLISHED,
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
                mediaAssetId: true,
                mediaAsset: {
                  select: {
                    id: true,
                    muxPlaybackId: true,
                    status: true,
                  },
                },
                resources: {
                  select: {
                    id: true,
                    assetId: true,
                    externalUrl: true,
                    resourceType: true,
                    title: true,
                  },
                },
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

    // Check user enrollment and access status
    const accessStatus = await this.determineAccessStatus(course.id, userId);

    // Get user progress if enrolled
    let rawEnrollment:
      | (Enrollment & { lessonProgress: LessonProgress[] })
      | undefined;
    let enrollment: Enrollment | undefined;

    if (userId && accessStatus === CourseAccessStatus.ENROLLED) {
      const enrollmentData = await this.prisma.enrollment.findFirst({
        where: {
          userId,
          courseId: course.id,
          status: EnrollmentStatus.ACTIVE,
        },
        include: {
          lessonProgress: true,
        },
      });

      if (enrollmentData) {
        rawEnrollment = enrollmentData;
        enrollment = enrollmentData;
      }
    }

    const progress = this.calculateWatchingProgress(course, rawEnrollment);

    // Process chapters and lessons with access control
    const chaptersWithAccessControl: ChapterWithAccessControl[] =
      this.mapChaptersWithAccessControl(
        course.chapters,
        accessStatus,
        rawEnrollment,
        userId,
      );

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

    // Construct the final response
    return {
      course: {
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
      },
      chapters: chaptersWithAccessControl,
      accessStatus,
      enrollment,
      progress,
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
    const enrollment: Enrollment | null =
      await this.prisma.enrollment.findFirst({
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
    const progress: UpdateLessonProgressResponse =
      await this.prisma.lessonProgress.upsert({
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

    return progress;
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

  /**
   * Calculate watching progress metrics.
   */
  private calculateWatchingProgress(
    course: { chapters: RawChapter[] },
    rawEnrollment?: Enrollment & { lessonProgress: LessonProgress[] },
  ): WatchingProgress | undefined {
    if (!rawEnrollment) return undefined;
    const totalLessons = course.chapters.reduce(
      (sum, chapter) => sum + chapter.lessons.length,
      0,
    );
    const completedLessons = rawEnrollment.lessonProgress.filter(
      (p) => p.isCompleted,
    ).length;
    return {
      completedLessons,
      totalLessons,
      progressPercentage:
        totalLessons > 0
          ? Math.round((completedLessons / totalLessons) * 100)
          : 0,
      lastAccessedAt: rawEnrollment.lastAccessedAt.toISOString(),
    };
  }

  /**
   * Map chapters and lessons with access control.
   */
  private mapChaptersWithAccessControl(
    chapters: RawChapter[],
    accessStatus: CourseAccessStatus,
    rawEnrollment?: Enrollment & { lessonProgress: LessonProgress[] },
    userId?: string,
  ): ChapterWithAccessControl[] {
    return chapters.map((chapter) => ({
      ...chapter,
      lessons: chapter.lessons.map((lesson: RawLesson) => {
        const lessonAccessStatus = this.determineLessonAccessStatus(
          lesson.isFreePreview,
          accessStatus,
        );
        const lessonProgress =
          userId && rawEnrollment
            ? rawEnrollment.lessonProgress.find((p) => p.lessonId === lesson.id)
            : undefined;
        return {
          ...lesson,
          accessStatus: lessonAccessStatus,
          isLocked: lessonAccessStatus === LessonAccessStatus.LOCKED,
          progress: lessonProgress
            ? {
                isCompleted: lessonProgress.isCompleted,
                lastPosition: lessonProgress.lastPositionSeconds,
                progressUpdatedAt: lessonProgress.updatedAt.toISOString(),
                progressPercentage: lessonProgress.progressPercentage,
              }
            : undefined,
        };
      }),
    }));
  }
}
