import { BaseRepository } from "@/core/repositories/base.repository";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ERROR_MESSAGES } from "../constants/course.constants";

/**
 * Service for handling course instructor management
 */
@Injectable()
export class CourseInstructorService extends BaseRepository {
  constructor(private prisma: PrismaService) {
    super("CourseInstructorService");
  }

  /**
   * Add an instructor to a course
   * @param courseId - Course ID
   * @param instructorId - Instructor user ID
   * @param isFeatured - Whether instructor is featured
   * @param canEdit - Whether instructor can edit course
   * @throws NotFoundException if course or user not found
   */
  async addInstructor(
    courseId: string,
    instructorId: string,
    isFeatured = false,
    canEdit = false,
  ): Promise<void> {
    const instructors = await this.getInstructors(courseId);

    // Verify user exists
    await this.verifyUserExists(instructorId);

    // Check if instructor is already assigned
    if (instructors.some((i) => i.instructorId === instructorId)) {
      throw new BadRequestException(
        ERROR_MESSAGES.INSTRUCTOR_ALREADY_ASSIGNED.replace(
          "%s",
          instructorId,
        ).replace("%s", courseId),
      );
    }

    // Get maximum display order
    const displayOrder = await this.getNextDisplayOrder(courseId);

    // Create instructor assignment
    await this.prisma.courseInstructor.create({
      data: {
        courseId,
        instructorId,
        isFeatured,
        canEdit,
        displayOrder,
      },
    });

    this.logger.log(`Added instructor ${instructorId} to course ${courseId}`);
  }

  /**
   * Remove an instructor from a course
   * @param courseId - Course ID
   * @param instructorId - Instructor user ID
   * @throws NotFoundException if relationship not found
   */
  async removeInstructor(
    courseId: string,
    instructorId: string,
  ): Promise<void> {
    // Verify relationship exists
    const relation = await this.prisma.courseInstructor.findUnique({
      where: { courseId_instructorId: { courseId, instructorId } },
    });

    if (!relation) {
      throw new NotFoundException(
        ERROR_MESSAGES.INSTRUCTOR_NOT_ASSIGNED.replace(
          "%s",
          instructorId,
        ).replace("%s", courseId),
      );
    }

    // Remove instructor
    await this.prisma.courseInstructor.delete({
      where: { courseId_instructorId: { courseId, instructorId } },
    });

    this.logger.log(
      `Removed instructor ${instructorId} from course ${courseId}`,
    );
  }

  /**
   * Get all instructors for a course
   * @param courseId - Course ID
   * @returns Array of instructors with relation details
   */
  async getInstructors(courseId: string) {
    await this.verifyCourseExists(courseId);

    return this.prisma.courseInstructor.findMany({
      where: { courseId },
      include: {
        instructor: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            headline: true,
          },
        },
      },
      orderBy: { displayOrder: "asc" },
    });
  }

  /**
   * Update instructor display order
   * @param courseId - Course ID
   * @param instructorId - Instructor user ID
   * @param displayOrder - New display order
   * @throws NotFoundException if relationship not found
   */
  async updateInstructorOrder(
    courseId: string,
    instructorId: string,
    displayOrder: number,
  ): Promise<void> {
    const relation = await this.prisma.courseInstructor.findUnique({
      where: { courseId_instructorId: { courseId, instructorId } },
    });

    if (!relation) {
      throw new NotFoundException(
        ERROR_MESSAGES.INSTRUCTOR_NOT_ASSIGNED.replace(
          "%s",
          instructorId,
        ).replace("%s", courseId),
      );
    }

    await this.prisma.courseInstructor.update({
      where: { courseId_instructorId: { courseId, instructorId } },
      data: { displayOrder },
    });
  }

  /**
   * Verify course exists
   * @param courseId - Course ID
   * @throws NotFoundException if course not found
   */
  private async verifyCourseExists(courseId: string): Promise<void> {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId, deletedAt: null },
    });

    if (!course) {
      throw new NotFoundException(
        ERROR_MESSAGES.COURSE_NOT_FOUND.replace("%s", courseId),
      );
    }
  }

  /**
   * Verify user exists
   * @param userId - User ID
   * @throws NotFoundException if user not found
   */
  private async verifyUserExists(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException(
        ERROR_MESSAGES.USER_NOT_FOUND.replace("%s", userId),
      );
    }
  }

  /**
   * Get next display order for a new instructor
   * @param courseId - Course ID
   * @returns Next display order value
   */
  private async getNextDisplayOrder(courseId: string): Promise<number> {
    const maxOrderResult = await this.prisma.courseInstructor.findFirst({
      where: { courseId },
      orderBy: { displayOrder: "desc" },
      select: { displayOrder: true },
    });

    return maxOrderResult ? maxOrderResult.displayOrder + 1 : 0;
  }
}
