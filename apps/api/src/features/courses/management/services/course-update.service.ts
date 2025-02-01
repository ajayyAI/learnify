import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { UpdateCourseDto, UpdateInstructorDto } from "../dto/course.dto";
import {
  COURSE_VALIDATION_RULES,
  CourseIncludes,
  CourseWithInstructors,
} from "../types/course.types";
import { SlugService } from "./slug.service";

@Injectable()
export class CourseUpdateService {
  private readonly logger = new Logger(CourseUpdateService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly slugService: SlugService,
  ) {}

  async updateCourse(
    id: string,
    dto: UpdateCourseDto,
  ): Promise<CourseWithInstructors> {
    try {
      const currentCourse = await this.getCurrentCourse(id);
      const updateData = await this.prepareUpdateData(dto, currentCourse);

      if (!updateData) return currentCourse;

      return await this.prisma.course.update({
        where: { id },
        data: updateData,
        include: CourseIncludes,
      });
    } catch (error) {
      this.logger.error(`Update failed: ${error.message}`, error.stack);
      throw new BadRequestException(`Course update failed: ${error.message}`);
    }
  }

  private async getCurrentCourse(id: string): Promise<CourseWithInstructors> {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: CourseIncludes,
    });

    if (!course) {
      throw new BadRequestException("Course not found");
    }

    return course;
  }

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: ignore
  private async prepareUpdateData(
    dto: UpdateCourseDto,
    current: CourseWithInstructors,
  ): Promise<Prisma.CourseUpdateInput | null> {
    const updateData: Prisma.CourseUpdateInput = {};
    let hasChanges = false;

    // Title and Slug
    if (dto.title && dto.title !== current.title) {
      updateData.title = dto.title;
      updateData.slug = await this.slugService.ensureUniqueSlug(dto.title);
      hasChanges = true;
    }

    // Basic Fields
    const basicFields = [
      "subtitle",
      "description",
      "categoryId",
      "level",
      "language",
    ];
    basicFields.forEach((field) => {
      if (dto[field] !== undefined && dto[field] !== current[field]) {
        updateData[field] = dto[field];
        hasChanges = true;
      }
    });

    // Pricing
    if (dto.price !== undefined || dto.discountPrice !== undefined) {
      const price = dto.price ?? current.price;
      const discountPrice = dto.discountPrice ?? current.discountPrice;

      if (discountPrice && discountPrice >= price) {
        throw new BadRequestException(
          "Discount price must be less than regular price",
        );
      }

      updateData.price = price;
      updateData.discountPrice = discountPrice;
      hasChanges = true;
    }

    // Arrays
    if (dto.learningGoals) {
      const cleaned = [...new Set(dto.learningGoals.map((g) => g.trim()))];
      updateData.learningGoals = cleaned;
      hasChanges = true;
    }

    if (dto.requirements) {
      const cleaned = [...new Set(dto.requirements.map((r) => r.trim()))];
      updateData.requirements = cleaned;
      hasChanges = true;
    }

    // Media Assets
    if (dto.thumbnailId && !this.isValidAssetId(dto.thumbnailId)) {
      throw new BadRequestException("Invalid thumbnail ID format");
    }
    if (dto.previewVideoId && !this.isValidAssetId(dto.previewVideoId)) {
      throw new BadRequestException("Invalid preview video ID format");
    }

    ["thumbnailId", "previewVideoId"].forEach((field) => {
      if (dto[field] !== undefined && dto[field] !== current[field]) {
        updateData[field] = dto[field];
        hasChanges = true;
      }
    });

    return hasChanges ? updateData : null;
  }

  private isValidAssetId(id: string): boolean {
    return COURSE_VALIDATION_RULES.ASSET_ID_PATTERN.test(id);
  }

  async updateInstructors(
    courseId: string,
    instructors: UpdateInstructorDto,
  ): Promise<CourseWithInstructors> {
    this.logger.debug(
      `Updating instructors for course ${courseId} with ${instructors.length} instructors`,
    );

    try {
      const course = await this.getCurrentCourse(courseId);

      await this.validateInstructors(instructors);

      this.checkDuplicateInstructors(instructors);

      const changes = await this.prepareInstructorChanges(course, instructors);

      if (!changes) {
        return course;
      }

      return await this.prisma.$transaction(async (tx) => {
        if (changes.delete.length > 0) {
          await tx.courseInstructor.deleteMany({
            where: {
              courseId,
              id: { in: changes.delete },
            },
          });
        }

        for (const update of changes.update) {
          await tx.courseInstructor.update({
            where: {
              id: update.id,
              courseId,
            },
            data: update.data,
          });
        }

        if (changes.create.length > 0) {
          await tx.courseInstructor.createMany({
            data: changes.create.map((instructor) => ({
              courseId,
              instructorId: instructor.instructorId,
              bio: instructor.bio ?? null,
              title: instructor.title ?? null,
              featured: instructor.featured ?? false,
            })),
          });
        }

        return await tx.course.findUnique({
          where: { id: courseId },
          include: CourseIncludes,
        });
      });
    } catch (error) {
      this.logger.error(
        `Failed to update instructors for course ${courseId}: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException(
        `Failed to update course instructors: ${error.message}`,
      );
    }
  }

  /**
   * Validates instructor existence and roles
   * @throws BadRequestException if validation fails
   */
  private async validateInstructors(
    instructors: UpdateInstructorDto,
  ): Promise<void> {
    const instructorIds = instructors.map((i) => i.instructorId);

    const validInstructors = await this.prisma.user.findMany({
      where: {
        id: { in: instructorIds },
        role: UserRole.INSTRUCTOR,
        isActive: true,
        deletedAt: null,
      },
      select: { id: true },
    });

    const validInstructorIds = new Set(validInstructors.map((i) => i.id));
    const invalidInstructors = instructorIds.filter(
      (id) => !validInstructorIds.has(id),
    );

    if (invalidInstructors.length > 0) {
      throw new BadRequestException(
        `Invalid or inactive instructors: ${invalidInstructors.join(", ")}`,
      );
    }
  }

  /**
   * Checks for duplicate instructors in the request
   * @throws BadRequestException if duplicates found
   */
  private checkDuplicateInstructors(instructors: UpdateInstructorDto): void {
    const seen = new Set<string>();
    const duplicates = instructors
      .map((i) => i.instructorId)
      .filter((id) => {
        if (seen.has(id)) return true;
        seen.add(id);
        return false;
      });

    if (duplicates.length > 0) {
      throw new BadRequestException(
        `Duplicate instructors found: ${duplicates.join(", ")}`,
      );
    }
  }

  /**
   * Prepares instructor changes by comparing current and new instructors for this specific course
   * @returns null if no changes, otherwise returns create, update, and delete operations
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: ignore
  private async prepareInstructorChanges(
    course: CourseWithInstructors,
    newInstructors: UpdateInstructorDto,
  ): Promise<{
    create: UpdateInstructorDto;
    update: { id: string; data: Prisma.CourseInstructorUpdateInput }[];
    delete: string[];
  } | null> {
    const currentInstructors = course.instructors;
    const changes = {
      create: [] as UpdateInstructorDto,
      update: [] as { id: string; data: Prisma.CourseInstructorUpdateInput }[],
      delete: [] as string[],
    };

    let hasChanges = false;

    for (const current of currentInstructors) {
      const newInstructor = newInstructors.find(
        (i) => i.instructorId === current.instructorId,
      );

      if (!newInstructor) {
        changes.delete.push(current.id);
        hasChanges = true;
        continue;
      }

      const updates: Prisma.CourseInstructorUpdateInput = {};

      if (
        newInstructor.bio !== undefined &&
        newInstructor.bio !== current.bio
      ) {
        updates.bio = newInstructor.bio;
        hasChanges = true;
      }
      if (
        newInstructor.title !== undefined &&
        newInstructor.title !== current.title
      ) {
        updates.title = newInstructor.title;
        hasChanges = true;
      }
      if (
        newInstructor.featured !== undefined &&
        newInstructor.featured !== current.featured
      ) {
        updates.featured = newInstructor.featured;
        hasChanges = true;
      }

      if (Object.keys(updates).length > 0) {
        changes.update.push({
          id: current.id,
          data: updates,
        });
      }
    }

    const currentInstructorIds = new Set(
      currentInstructors.map((i) => i.instructorId),
    );
    const instructorsToCreate = newInstructors.filter(
      (i) => !currentInstructorIds.has(i.instructorId),
    );

    if (instructorsToCreate.length > 0) {
      changes.create = instructorsToCreate;
      hasChanges = true;
    }

    return hasChanges ? changes : null;
  }
}
