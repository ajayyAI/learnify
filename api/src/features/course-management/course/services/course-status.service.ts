import { CourseAccessStatus } from '@/core/types';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { EnrollmentStatus } from '@prisma/client';

/**
 * Service for managing course publication status
 */
@Injectable()
export class CourseStatusService {
  constructor(private readonly prisma: PrismaService) {}

  async courseEnrollmentStatus(
    courseId: string,
    userId: string,
  ): Promise<CourseAccessStatus> {
    if (!userId) {
      return CourseAccessStatus.NOT_ENROLLED;
    }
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
      return CourseAccessStatus.NOT_ENROLLED;
    }

    return enrollment.status === EnrollmentStatus.COMPLETED ||
      enrollment.status === EnrollmentStatus.ACTIVE
      ? CourseAccessStatus.ENROLLED
      : CourseAccessStatus.NOT_ENROLLED;
  }
}
