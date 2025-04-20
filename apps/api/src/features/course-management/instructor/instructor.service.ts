import { BaseRepository } from "@/core/repositories/base.repository";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Course, InstructorRole, InstructorStatus, User } from "@prisma/client";
import { ERROR_MESSAGES } from "./constants/instructor.constant";

/**
 * Service for handling course instructor management
 */
@Injectable()
export class InstructorService extends BaseRepository {
  constructor(private prisma: PrismaService) {
    super("InstructorService");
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
    isFeatured: boolean,
    canEdit: boolean,
    inviterId: string,
  ): Promise<void> {
    const instructors = await this.getInstructors(courseId);

    // Verify user exists
    await this.findUser(instructorId);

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

    await this.prisma.courseInstructor.create({
      data: {
        course: { connect: { id: courseId } },
        instructor: { connect: { id: instructorId } },
        invitedBy: { connect: { id: inviterId } },
        role: InstructorRole.LEAD, // set lead role for now // TODO: change this to CO_INSTRUCTOR and control in the UI for admin
        status: InstructorStatus.ACCEPTED,
        acceptedAt: new Date(),
        isFeatured,
        canEdit,
        canManageQA: false,
        displayOrder,
      },
    });

    this.logger.log(`Added instructor ${instructorId} to course ${courseId}`);
  }

  /**
   * Get all instructors for a course
   * @param courseId - Course ID
   * @returns Array of instructors with relation details
   */
  async getInstructors(courseId: string) {
    await this.findCourse(courseId);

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
   * Invite one or many instructors. Idempotent – existing INVITED rows are skipped.
   */
  async invite(
    courseId: string,
    inviterId: string,
    userIds: string[],
    role: InstructorRole = InstructorRole.CO_INSTRUCTOR,
    options?: {
      isFeatured?: boolean;
      canEdit?: boolean;
      canManageQA?: boolean;
    },
  ) {
    await this.findCourse(courseId);

    const data = userIds.map((uid) => ({
      courseId,
      instructorId: uid,
      invitedById: inviterId,
      role,
      ...options,
    }));

    // Upsert to avoid duplicate errors when re‑inviting
    await this.prisma.$transaction(
      data.map((d) =>
        this.prisma.courseInstructor.upsert({
          where: {
            courseId_instructorId: { courseId, instructorId: d.instructorId },
          },
          create: d,
          update: {
            status: InstructorStatus.INVITED,
            invitedAt: new Date(),
            invitedById: inviterId,
            role: d.role,
            isFeatured: d.isFeatured ?? false,
            canEdit: d.canEdit ?? false,
            canManageQA: d.canManageQA ?? false,
          },
        }),
      ),
    );
  }

  /**
   * Remove an instructor from a course (hard delete)
   * @param courseId - Course ID
   * @param instructorId - Instructor user ID
   * @throws NotFoundException if relationship not found
   */
  async hardRemoveInstructor(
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
   * Soft‑remove (REMOVED) instructor (status only)
   * @param courseId - Course ID
   * @param instructorId - Instructor user ID
   */
  async softRemoveInstructor(
    courseId: string,
    instructorId: string,
  ): Promise<void> {
    await this.prisma.courseInstructor.update({
      where: { courseId_instructorId: { courseId, instructorId } },
      data: { status: InstructorStatus.REMOVED },
    });
  }

  /** Instructor accepts an invite */
  async accept(courseId: string, instructorId: string) {
    const relation = await this.findRelationOrThrow(courseId, instructorId);

    if (relation.status !== InstructorStatus.INVITED) {
      throw new BadRequestException(
        ERROR_MESSAGES.INSTRUCTOR_ALREADY_ACCEPTED.replace(
          "%s",
          instructorId,
        ).replace("%s", courseId),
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

  /** Update role/flags */
  async update(
    courseId: string,
    instructorId: string,
    data: Partial<{
      role: InstructorRole;
      isFeatured: boolean;
      canEdit: boolean;
      canManageQA: boolean;
      displayOrder: number;
    }>,
  ) {
    return await this.prisma.courseInstructor.update({
      where: { courseId_instructorId: { courseId, instructorId } },
      data,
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
          "%s",
          instructorId,
        ).replace("%s", courseId),
      );
    }
    return rel;
  }

  /**
   * Find course by ID
   * @param courseId - Course ID
   * @throws NotFoundException if course not found
   */
  async findCourse(courseId: string): Promise<Course> {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId, deletedAt: null },
    });

    if (!course) {
      throw new NotFoundException(
        ERROR_MESSAGES.COURSE_NOT_FOUND.replace("%s", courseId),
      );
    }

    return course;
  }

  /**
   * Find user by ID
   * @param userId - User ID
   * @throws NotFoundException if user not found
   */
  async findUser(userId: string): Promise<User> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException(
        ERROR_MESSAGES.USER_NOT_FOUND.replace("%s", userId),
      );
    }

    return user;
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
