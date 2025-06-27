import { BaseRepository } from '@/core/repositories/base.repository';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InstructorStatus } from '@prisma/client';
import { ERROR_MESSAGES } from './constants/instructor.constant';

/**
 * Service for handling course instructor management
 */
@Injectable()
export class InstructorService extends BaseRepository {
  constructor(private prisma: PrismaService) {
    super('InstructorService');
  }

  /** Instructor accepts an invite */
  async accept(courseId: string, instructorId: string) {
    const relation = await this.findRelationOrThrow(courseId, instructorId);

    if (relation.status !== InstructorStatus.INVITED) {
      throw new BadRequestException(
        ERROR_MESSAGES.INSTRUCTOR_ALREADY_ACCEPTED.replace(
          '%s',
          instructorId,
        ).replace('%s', courseId),
      );
    }

    return await this.prisma.courseInstructor.update({
      where: { courseId_instructorId: { courseId, instructorId } },
      data: { status: InstructorStatus.ACCEPTED, acceptedAt: new Date() },
    });
  }

  /** Instructor declines an invite */
  async decline(courseId: string, instructorId: string) {
    return await this.prisma.courseInstructor.updateMany({
      where: {
        courseId,
        instructorId,
        status: InstructorStatus.INVITED,
      },
      data: { status: InstructorStatus.DECLINED },
    });
  }

  // ————— helpers —————
  private async findRelationOrThrow(courseId: string, instructorId: string) {
    const rel = await this.prisma.courseInstructor.findUnique({
      where: { courseId_instructorId: { courseId, instructorId } },
    });
    if (!rel) {
      throw new NotFoundException(
        ERROR_MESSAGES.INSTRUCTOR_INVITE_NOT_FOUND.replace(
          '%s',
          instructorId,
        ).replace('%s', courseId),
      );
    }
    return rel;
  }
}
