import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { ContentState, Course, Prisma, UserRole } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { UpdateCourseDto } from "../dto/course.dto";
import {
  COURSE_VALIDATION_RULES,
  CourseIncludes,
  CourseUpdateData,
  CourseWithInstructors,
} from "../types/course.types";
import { CourseValidationService } from "./course-validation.service";
import { SlugService } from "./slug.service";

@Injectable()
export class CourseUpdateService {
  private readonly logger = new Logger(CourseUpdateService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly slugService: SlugService,
    private readonly courseValidationService: CourseValidationService,
  ) {}

  /**
   * Updates a course with the provided data
   * @param id Course ID
   * @param dto Update data
   * @returns Updated course
   * @throws BadRequestException if course not found or validation fails
   */
  async updateCourse(
    id: string,
    dto: UpdateCourseDto,
  ): Promise<CourseWithInstructors> {
    this.logger.debug(`Starting course update for ${id}`);

    try {
      const currentCourse = await this.findCourseById(id);

      if (currentCourse.status === ContentState.PUBLISHED) {
        throw new BadRequestException("Cannot update a published course");
      }

      const updateData = await this.buildUpdateData(dto, currentCourse);

      // If no changes, return current course
      if (!updateData) {
        return currentCourse;
      }

      // Execute update
      const result = await this.executeUpdate(id, updateData);

      this.logger.debug(`Successfully updated course ${id}`);
      return result;
    } catch (error) {
      this.logger.error(
        `Failed to update course ${id}: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException(
        `Failed to update course: ${error.message}`,
      );
    }
  }

  private async findCourseById(id: string) {
    this.logger.debug(`Finding course ${id}`);
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: CourseIncludes,
    });

    this.logger.debug(`Found course ${id}: ${JSON.stringify(course)}`);
    if (!course) {
      throw new BadRequestException(`Course with ID ${id} not found`);
    }

    return course;
  }

  private async buildUpdateData(
    dto: UpdateCourseDto,
    currentCourse: Course,
  ): Promise<CourseUpdateData | null> {
    try {
      const updateData: Partial<CourseUpdateData> = {};

      // Batch process all field updates
      await Promise.all([
        this.processTitleUpdate(dto, currentCourse, updateData),
        this.processBasicUpdates(dto, currentCourse, updateData),
        this.processPriceUpdates(dto, currentCourse, updateData),
        this.processArrayUpdates(dto, currentCourse, updateData),
        this.processAssetUpdates(dto, currentCourse, updateData),
        this.processInstructorUpdates(dto, currentCourse, updateData),
      ]);

      return Object.keys(updateData).length === 0
        ? null
        : (updateData as CourseUpdateData);
    } catch (error) {
      this.logger.error(
        `Failed to build update data: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  private async processTitleUpdate(
    dto: UpdateCourseDto,
    currentCourse: Course,
    updateData: Partial<CourseUpdateData>,
  ): Promise<void> {
    if (dto.title && dto.title !== currentCourse.title) {
      this.logger.debug(`Updating title for course ${currentCourse.id}`);
      updateData.title = dto.title;
      updateData.slug = await this.slugService.ensureUniqueSlug(dto.title);
    }
  }

  private async processBasicUpdates(
    dto: UpdateCourseDto,
    currentCourse: Course,
    updateData: Partial<CourseUpdateData>,
  ): Promise<void> {
    const updates = [
      {
        field: "subtitle",
        value: dto.subtitle,
        current: currentCourse.subtitle,
      },
      {
        field: "description",
        value: dto.description,
        current: currentCourse.description,
      },
      {
        field: "categoryId",
        value: dto.categoryId,
        current: currentCourse.categoryId,
      },
      { field: "level", value: dto.level, current: currentCourse.level },
      {
        field: "language",
        value: dto.language,
        current: currentCourse.language,
      },
    ];

    updates.forEach(({ field, value, current }) => {
      if (value !== undefined && value !== current) {
        updateData[field] = value;
      }
    });
  }

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: ignore
  private processPriceUpdates(
    dto: UpdateCourseDto,
    currentCourse: Course,
    updateData: Partial<CourseUpdateData>,
  ): void {
    if (dto.price !== undefined) {
      const newPrice = new Prisma.Decimal(dto.price);

      if (
        currentCourse.discountPrice !== null &&
        newPrice.lt(currentCourse.discountPrice)
      ) {
        throw new BadRequestException(
          "Regular price cannot be less than the discount price",
        );
      }

      if (!currentCourse.price.equals(newPrice)) {
        updateData.price = newPrice;
      }
    }

    if (dto.discountPrice !== undefined) {
      const currentDiscount = currentCourse.discountPrice;
      const newDiscount =
        dto.discountPrice !== null
          ? new Prisma.Decimal(dto.discountPrice)
          : null;

      if (this.hasDiscountPriceChanged(currentDiscount, newDiscount)) {
        const comparisonPrice =
          dto.price !== undefined
            ? new Prisma.Decimal(dto.price)
            : currentCourse.price;

        if (
          newDiscount !== null &&
          comparisonPrice !== null &&
          newDiscount.gte(comparisonPrice)
        ) {
          throw new BadRequestException(
            "Discounted price must be less than regular price",
          );
        }
        updateData.discountPrice = newDiscount;
      }
    }
  }

  private processArrayUpdates(
    dto: UpdateCourseDto,
    currentCourse: Course,
    updateData: Partial<CourseUpdateData>,
  ): void {
    if (
      dto.learningGoals &&
      !this.areArraysEqual(dto.learningGoals, currentCourse.learningGoals)
    ) {
      if (
        dto.learningGoals.length < COURSE_VALIDATION_RULES.MIN_LEARNING_GOALS ||
        dto.learningGoals.length > COURSE_VALIDATION_RULES.MAX_LEARNING_GOALS
      ) {
        throw new BadRequestException(
          `Learning goals must be between ${COURSE_VALIDATION_RULES.MIN_LEARNING_GOALS} and ${COURSE_VALIDATION_RULES.MAX_LEARNING_GOALS}`,
        );
      }
      updateData.learningGoals = [...new Set(dto.learningGoals)];
    }

    if (
      dto.requirements &&
      !this.areArraysEqual(dto.requirements, currentCourse.requirements)
    ) {
      if (
        dto.requirements.length < COURSE_VALIDATION_RULES.MIN_REQUIREMENTS ||
        dto.requirements.length > COURSE_VALIDATION_RULES.MAX_REQUIREMENTS
      ) {
        throw new BadRequestException(
          `Requirements must be between ${COURSE_VALIDATION_RULES.MIN_REQUIREMENTS} and ${COURSE_VALIDATION_RULES.MAX_REQUIREMENTS}`,
        );
      }
      updateData.requirements = [...new Set(dto.requirements)];
    }
  }

  private async processAssetUpdates(
    dto: UpdateCourseDto,
    currentCourse: Course,
    updateData: Partial<CourseUpdateData>,
  ): Promise<void> {
    const assetUpdates = [
      {
        field: "thumbnailId",
        value: dto.thumbnailId,
        current: currentCourse.thumbnailId,
      },
      {
        field: "previewVideoId",
        value: dto.previewVideoId,
        current: currentCourse.previewVideoId,
      },
    ];

    for (const { field, value, current } of assetUpdates) {
      if (value !== undefined && value !== current) {
        if (value !== null) {
          await this.courseValidationService.validateAsset(value);
        }
        updateData[field] = value;
      }
    }
  }

  private async processInstructorUpdates(
    dto: UpdateCourseDto,
    currentCourse: Course,
    updateData: Partial<CourseUpdateData>,
  ): Promise<void> {
    if (!dto.instructors) return;

    // Validate instructor count
    if (
      dto.instructors.length < COURSE_VALIDATION_RULES.MIN_INSTRUCTORS ||
      dto.instructors.length > COURSE_VALIDATION_RULES.MAX_INSTRUCTORS
    ) {
      throw new BadRequestException(
        `Number of instructors must be between ${COURSE_VALIDATION_RULES.MIN_INSTRUCTORS} and ${COURSE_VALIDATION_RULES.MAX_INSTRUCTORS}`,
      );
    }

    const currentInstructors = await this.prisma.courseInstructor.findMany({
      where: { courseId: currentCourse.id },
      select: { id: true, instructorId: true },
    });

    // Create sets for efficient lookup
    const currentInstructorIds = new Set(
      currentInstructors.map((i) => i.instructorId),
    );
    const newInstructorIds = new Set(
      dto.instructors.map((i) => i.instructorId),
    );

    // Validate all instructors exist and have INSTRUCTOR role
    const instructors = await this.prisma.user.findMany({
      where: {
        id: { in: Array.from(newInstructorIds) },
      },
      select: { id: true, role: true },
    });

    const invalidInstructors = instructors.filter(
      (i) => i.role !== UserRole.INSTRUCTOR,
    );
    if (invalidInstructors.length > 0) {
      throw new BadRequestException(
        `Users ${invalidInstructors.map((i) => i.id).join(", ")} must have INSTRUCTOR role`,
      );
    }

    // Calculate changes
    const instructorsToCreate = dto.instructors.filter(
      (i) => !currentInstructorIds.has(i.instructorId),
    );
    const instructorsToDelete = currentInstructors.filter(
      (i) => !newInstructorIds.has(i.instructorId),
    );
    const instructorsToUpdate = dto.instructors.filter((i) =>
      currentInstructorIds.has(i.instructorId),
    );

    // Add instructor updates to updateData
    updateData.instructors = {
      deleteMany: {
        id: { in: instructorsToDelete.map((i) => i.id) },
      },
      create: instructorsToCreate.map((instructor) => ({
        instructorId: instructor.instructorId,
        bio: instructor.bio,
        title: instructor.title,
        featured: instructor.featured,
      })),
      update: instructorsToUpdate.map((instructor) => ({
        where: {
          courseId_instructorId: {
            courseId: currentCourse.id,
            instructorId: instructor.instructorId,
          },
        },
        data: {
          bio: instructor.bio,
          title: instructor.title,
          featured: instructor.featured,
        },
      })),
    };
  }

  private async executeUpdate(id: string, updateData: CourseUpdateData) {
    return await this.prisma.course.update({
      where: { id },
      data: updateData,
      include: CourseIncludes,
    });
  }

  private areArraysEqual<T>(arr1: T[], arr2: T[]): boolean {
    if (!(arr1 && arr2) || arr1.length !== arr2.length) return false;
    return arr1.every((item, index) => item === arr2[index]);
  }

  private hasDiscountPriceChanged(
    currentDiscount: Prisma.Decimal | null,
    newDiscount: Prisma.Decimal | null,
  ): boolean {
    if (currentDiscount === null && newDiscount === null) return false;
    if (currentDiscount === null || newDiscount === null) return true;
    return !currentDiscount.equals(newDiscount);
  }
}
