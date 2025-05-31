import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable } from "@nestjs/common";
import { Enrollment, EnrollmentStatus } from "@prisma/client";
import {
  CourseAccessStatus,
  LessonAccessStatus,
} from "../interfaces/watching.interface";

/**
 * Service responsible for handling access control to courses and lessons
 */
@Injectable()
export class AccessControlService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Determine course access status based on user enrollment
   * @param courseId - Course ID
   * @param userId - User ID (optional)
   * @returns Access status
   */
  async determineAccessStatus(
    courseId: string,
    userId?: string,
  ): Promise<{
    accessStatus: CourseAccessStatus;
    enrollment: Partial<Enrollment> | null;
  }> {
    if (!userId) {
      return {
        accessStatus: CourseAccessStatus.NOT_ENROLLED,
        enrollment: null,
      };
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
      select: {
        id: true,
        status: true,
        progressPercentage: true,
        lastLessonId: true,
        enrolledAt: true,
        completedAt: true,
      },
    });

    const accessStatus = enrollment
      ? CourseAccessStatus.ENROLLED
      : CourseAccessStatus.NOT_ENROLLED;
    return { accessStatus, enrollment };
  }

  /**
   * Determine lesson access status based on preview flag and enrollment status
   * @param isFreePreview - Whether lesson is free preview
   * @param courseAccessStatus - Course access status
   * @returns Lesson access status
   */
  determineLessonAccessStatus(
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
}
