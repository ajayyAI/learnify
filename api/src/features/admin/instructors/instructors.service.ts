import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  CourseInstructor,
  InstructorStatus,
  PublishStatus,
} from '@prisma/client';
import { CourseInstructorsUpdateDto } from './dto/course-instructors-update.dto';

@Injectable()
export class InstructorsService {
  private readonly logger = new Logger(InstructorsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async updateCourseInstructors(
    courseId: string,
    inviterId: string,
    updateDto: CourseInstructorsUpdateDto,
  ) {
    this.logger.log(`Syncing instructors for course: ${courseId}`);

    const course = await this.prisma.course.findUnique({
      where: { id: courseId, deletedAt: null },
      select: {
        id: true,
        status: true,
        _count: {
          select: {
            enrollments: true,
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Validate instructor changes for published courses
    this.validateInstructorChanges(course, updateDto);

    const currentInstructors = await this.prisma.courseInstructor.findMany({
      where: { courseId },
    });

    const desiredInstructors = updateDto.instructors;

    const instructorsToAdd = desiredInstructors.filter(
      (d) => !currentInstructors.some((c) => c.instructorId === d.instructorId),
    );

    const instructorsToUpdate = desiredInstructors.filter((d) =>
      currentInstructors.some((c) => c.instructorId === d.instructorId),
    );

    const instructorsToRemove = currentInstructors.filter(
      (c) => !desiredInstructors.some((d) => d.instructorId === c.instructorId),
    );

    try {
      await this.prisma.$transaction(async (tx) => {
        // 1. Remove instructors who are no longer in the list
        if (instructorsToRemove.length > 0) {
          await tx.courseInstructor.deleteMany({
            where: {
              courseId,
              instructorId: {
                in: instructorsToRemove.map((i) => i.instructorId),
              },
            },
          });
          this.logger.log(
            `Removed ${instructorsToRemove.length} instructors from course ${courseId}`,
          );
        }

        // 2. Update existing instructors
        if (instructorsToUpdate.length > 0) {
          for (const instructor of instructorsToUpdate) {
            const current = currentInstructors.find(
              (c) => c.instructorId === instructor.instructorId,
            ) as CourseInstructor;

            // Only update if there are actual changes
            if (
              current.role !== instructor.role ||
              current.isFeatured !== instructor.isFeatured ||
              current.canEdit !== instructor.canEdit ||
              current.canManageQA !== instructor.canManageQA ||
              current.displayOrder !== instructor.displayOrder
            ) {
              await tx.courseInstructor.update({
                where: {
                  courseId_instructorId: {
                    courseId,
                    instructorId: instructor.instructorId,
                  },
                },
                data: {
                  role: instructor.role,
                  isFeatured: instructor.isFeatured,
                  canEdit: instructor.canEdit,
                  canManageQA: instructor.canManageQA,
                  displayOrder: instructor.displayOrder,
                },
              });
            }
          }
          this.logger.log(
            `Updated ${instructorsToUpdate.length} instructors for course ${courseId}`,
          );
        }

        // 3. Add new instructors
        if (instructorsToAdd.length > 0) {
          await tx.courseInstructor.createMany({
            data: instructorsToAdd.map((i) => ({
              courseId,
              instructorId: i.instructorId,
              invitedById: inviterId,
              role: i.role,
              isFeatured: i.isFeatured,
              canEdit: i.canEdit,
              canManageQA: i.canManageQA,
              displayOrder: i.displayOrder,
              status: InstructorStatus.ACCEPTED, // TODO: Remove this once we have a proper way to update instructor status
              invitedAt: new Date(),
            })),
          });
          this.logger.log(
            `Added ${instructorsToAdd.length} new instructors to course ${courseId}`,
          );
        }
      });

      this.logger.log(`Successfully synced instructors for course ${courseId}`);

      // Return the final state of instructors for the course
      return this.prisma.courseInstructor.findMany({
        where: { courseId },
        include: {
          instructor: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
        orderBy: {
          displayOrder: 'asc',
        },
      });
    } catch (error) {
      this.logger.error(
        `Failed to sync instructors for course ${courseId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Validate instructor changes for published courses
   */
  private validateInstructorChanges(
    course: {
      id: string;
      status: PublishStatus;
      _count: { enrollments: number };
    },
    updateDto: CourseInstructorsUpdateDto,
  ) {
    // Only validate for published courses
    if (course.status !== PublishStatus.PUBLISHED) {
      return;
    }

    // Published courses must have at least one instructor
    if (updateDto.instructors.length === 0) {
      throw new BadRequestException(
        'Published courses must have at least one instructor. Unpublish the course first to remove all instructors.',
      );
    }

    // Additional protection for courses with enrollments
    if (course._count.enrollments > 0 && updateDto.instructors.length === 0) {
      throw new BadRequestException(
        `Cannot remove all instructors from a published course with ${course._count.enrollments} enrolled students.`,
      );
    }
  }
}
