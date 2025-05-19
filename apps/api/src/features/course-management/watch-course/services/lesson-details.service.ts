import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { ContentType, EnrollmentStatus, LessonProgress } from "@prisma/client";
import {
  CourseAccessStatus,
  LessonAccessStatus,
  LessonDetails,
} from "../interfaces/watching.interface";
import { AccessControlService } from "./access-control.service";

/**
 * Service responsible for retrieving lesson details
 */
@Injectable()
export class LessonDetailsService {
  private readonly logger = new Logger(LessonDetailsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly accessControlService: AccessControlService,
  ) {}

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
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Process lesson details and apply access control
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
    const accessStatus = await this.accessControlService.determineAccessStatus(
      courseId,
      userId,
    );
    const isEnrolled = accessStatus === CourseAccessStatus.ENROLLED;
    const lessonAccessStatus =
      this.accessControlService.determineLessonAccessStatus(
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

        // Update lastLessonId in enrollment to track the most recently accessed lesson
        await this.prisma.enrollment.update({
          where: { id: enrollment.id },
          data: {
            lastLessonId: lesson.id,
            lastAccessedAt: new Date(),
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
    let content: unknown = null;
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
      mediaAsset:
        accessStatus === CourseAccessStatus.ENROLLED ? lesson.mediaAsset : null,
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
}
