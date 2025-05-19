import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { Enrollment, EnrollmentStatus } from "@prisma/client";

/**
 * Service responsible for verifying lesson access permissions
 */
@Injectable()
export class LessonAccessService {
  private readonly logger = new Logger(LessonAccessService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Find lesson and verify course access
   * @param lessonId - Lesson ID
   * @param userId - User ID
   * @returns Course ID and enrollment
   */
  async verifyLessonAccess(
    lessonId: string,
    userId: string,
  ): Promise<{ courseId: string; enrollment: Enrollment }> {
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
        this.logger.warn(`Lesson not found: ${lessonId}`);
        throw new NotFoundException("Lesson not found");
      }

      courseId = lesson.chapter.courseId;
    } catch (error) {
      this.logger.error(
        `Error finding lesson ${lessonId}: ${error.message}`,
        error.stack,
      );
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
      this.logger.warn(
        `User ${userId} attempted to update progress for lesson ${lessonId} but is not enrolled in course ${courseId}`,
      );
      throw new UnauthorizedException("User is not enrolled in this course");
    }

    return { courseId, enrollment };
  }

  /**
   * Get lesson details including duration and content type
   * @param lessonId - Lesson ID
   * @returns Lesson details
   */
  async getLessonDetails(lessonId: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: {
        id: true,
        durationSeconds: true,
        contentType: true,
      },
    });

    if (!lesson) {
      throw new NotFoundException("Lesson not found");
    }

    return lesson;
  }
}
