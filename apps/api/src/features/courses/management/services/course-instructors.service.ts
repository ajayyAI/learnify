import { BadRequestException, Injectable } from "@nestjs/common";
import { CourseInstructor, Prisma, UserRole } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { UpdateInstructorDto } from "../dto/course.dto";
import {
  COURSE_VALIDATION_RULES,
  CourseIncludes,
  CourseWithInstructors,
} from "../types/course.types";

interface InstructorChanges {
  create: UpdateInstructorDto[];
  update: Array<{
    instructorId: string;
    featured: boolean;
    order: number;
  }>;
  delete: string[];
}

@Injectable()
export class CourseInstructorService {
  private readonly MAX_INSTRUCTORS =
    COURSE_VALIDATION_RULES.MAX_INSTRUCTORS || 5;

  constructor(private readonly prisma: PrismaService) {}

  async updateCourseInstructors(
    courseId: string,
    instructorUpdates: UpdateInstructorDto[],
  ): Promise<CourseWithInstructors> {
    // Normalize the payload order: regardless of any value sent by the client,
    // assign sequential order numbers based on the array order.
    const normalizedInstructorUpdates = instructorUpdates.map(
      (instr, index) => ({
        ...instr,
        order: index + 1,
      }),
    );

    return this.prisma.$transaction(async (tx) => {
      // 1. Validate Input using the normalized payload
      await this.validateInstructorUpdates(normalizedInstructorUpdates, tx);

      // 2. Get current instructors assigned to the course.
      const currentInstructors = await tx.courseInstructor.findMany({
        where: { courseId },
      });

      // 3. Process Changes: determine which instructors to create, update, or delete.
      const changes = this.calculateInstructorChanges(
        currentInstructors,
        normalizedInstructorUpdates,
      );

      // 4. Apply Changes Transactionally.
      await this.applyInstructorChanges(courseId, changes, tx);

      // 5. Ensure at Least One Featured Instructor.
      await this.ensureFeaturedInstructor(courseId, tx);

      // 6. Return the Updated Course with full includes.
      return tx.course.findUnique({
        where: { id: courseId },
        include: CourseIncludes,
      });
    });
  }

  private async validateInstructorUpdates(
    instructors: UpdateInstructorDto[],
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    // Validate array length.
    if (instructors.length > this.MAX_INSTRUCTORS) {
      throw new BadRequestException(
        `Maximum ${this.MAX_INSTRUCTORS} instructors allowed`,
      );
    }
    if (instructors.length === 0) {
      throw new BadRequestException("At least one instructor is required");
    }

    // Check for duplicate instructor IDs in the payload.
    const instructorIds = instructors.map((i) => i.instructorId);
    const uniqueIds = new Set(instructorIds);
    if (uniqueIds.size !== instructorIds.length) {
      const duplicates = instructorIds.filter(
        (id, index) => instructorIds.indexOf(id) !== index,
      );
      throw new BadRequestException(
        `Duplicate instructor IDs: ${duplicates.join(", ")}`,
      );
    }

    // Validate that each instructor exists, is active, and holds the correct role.
    const validInstructors = await tx.user.findMany({
      where: {
        id: { in: instructorIds },
        role: UserRole.INSTRUCTOR,
        isActive: true,
      },
      select: { id: true },
    });
    const invalidIds = instructorIds.filter(
      (id) => !validInstructors.some((i) => i.id === id),
    );
    if (invalidIds.length > 0) {
      throw new BadRequestException(
        `Invalid or inactive instructors: ${invalidIds.join(", ")}`,
      );
    }
  }

  private calculateInstructorChanges(
    current: CourseInstructor[],
    updates: UpdateInstructorDto[],
  ): InstructorChanges {
    const changes: InstructorChanges = {
      create: [],
      update: [],
      delete: [],
    };

    // Build a map from instructorId to update data.
    const updateMap = new Map(
      updates.map((update) => [update.instructorId, update]),
    );

    // For instructors already assigned to the course, check if they remain in the payload.
    for (const currentInstructor of current) {
      const update = updateMap.get(currentInstructor.instructorId);
      if (update) {
        // If the featured flag or order has changed, mark for update.
        if (
          update.featured !== currentInstructor.featured ||
          update.order !== currentInstructor.order
        ) {
          changes.update.push({
            instructorId: currentInstructor.instructorId,
            featured: update.featured,
            order: update.order,
          });
        }
        // Remove processed instructor from the map.
        updateMap.delete(currentInstructor.instructorId);
      } else {
        // If not present in the payload, mark for deletion.
        changes.delete.push(currentInstructor.instructorId);
      }
    }

    // Any remaining entries in updateMap are new instructors.
    changes.create.push(...Array.from(updateMap.values()));

    return changes;
  }

  /**
   * Applies deletions, updates, and creations for course instructors.
   * The order values are already normalized to sequential numbers.
   */
  private async applyInstructorChanges(
    courseId: string,
    changes: InstructorChanges,
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    // First, delete instructors not present in the new payload.
    if (changes.delete.length > 0) {
      await tx.courseInstructor.deleteMany({
        where: {
          courseId,
          instructorId: { in: changes.delete },
        },
      });
    }

    // Then, apply updates.
    for (const update of changes.update) {
      await tx.courseInstructor.update({
        where: {
          courseId_instructorId: {
            courseId,
            instructorId: update.instructorId,
          },
        },
        data: {
          featured: update.featured,
          order: update.order,
        },
      });
    }

    // Finally, create new instructor assignments.
    for (const create of changes.create) {
      await tx.courseInstructor.create({
        data: {
          courseId,
          instructorId: create.instructorId,
          featured: create.featured,
          order: create.order,
        },
      });
    }
  }

  /**
   * Ensures that at least one instructor is marked as featured.
   * If none are featured, the instructor with the lowest order is promoted.
   */
  private async ensureFeaturedInstructor(
    courseId: string,
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    const featuredCount = await tx.courseInstructor.count({
      where: {
        courseId,
        featured: true,
      },
    });
    if (featuredCount > 0) return;

    // If none are featured, promote the instructor with the lowest order.
    const firstInstructor = await tx.courseInstructor.findFirst({
      where: { courseId },
      orderBy: { order: "asc" },
    });
    if (firstInstructor) {
      await tx.courseInstructor.update({
        where: {
          courseId_instructorId: {
            courseId,
            instructorId: firstInstructor.instructorId,
          },
        },
        data: { featured: true },
      });
    }
  }
}
