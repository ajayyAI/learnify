import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  Enrollment,
  EnrollmentStatus,
  LessonProgress,
  PublishStatus,
  UserRole,
} from "@prisma/client";
import {
  ChapterSummary,
  CourseAccessStatus,
  CourseStructure,
  LessonAccessStatus,
} from "../interfaces/watching.interface";
import { AccessControlService } from "./access-control.service";

/**
 * Service responsible for retrieving course structure (chapters and lessons)
 */
@Injectable()
export class CourseStructureService {
  private readonly logger = new Logger(CourseStructureService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly accessControlService: AccessControlService,
  ) {}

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
    const accessStatus = await this.accessControlService.determineAccessStatus(
      course.id,
      userId,
    );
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
          const lessonAccessStatus =
            this.accessControlService.determineLessonAccessStatus(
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
}
