import { BaseRepository } from "@/core/repositories/base.repository";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Course } from "@prisma/client";
import { ERROR_MESSAGES } from "../constants/course.constants";
import { CreateCourseDto, UpdateCourseDto } from "../dto";
import {
  createCourseSlug,
  createCourseUpdateData,
  hasContentUpdates,
} from "../utils/course.utils";
import { CourseValidationService } from "./course-validation.service";

/**
 * Service for handling course mutations (create, update, delete)
 */
@Injectable()
export class CourseMutationService extends BaseRepository {
  constructor(
    private prisma: PrismaService,
    private validationService: CourseValidationService,
  ) {
    super("CourseMutationService");
  }

  /**
   * Create a new course
   * @param data - Course creation data
   * @param creatorId - ID of the creator
   * @returns Created course
   * @throws NotFoundException if category not found
   */
  async create(data: CreateCourseDto, creatorId: string): Promise<Course> {
    // Validate category exists
    const categoryExists = await this.prisma.category.findUnique({
      where: { id: data.categoryId },
    });

    if (!categoryExists) {
      throw new NotFoundException(
        ERROR_MESSAGES.CATEGORY_NOT_FOUND.replace("%s", data.categoryId),
      );
    }

    // Create slug from title
    const baseSlug = createCourseSlug(data.title);
    let slug = baseSlug;

    // Check for duplicate slug
    const existingCourse = await this.prisma.course.findUnique({
      where: { slug },
    });

    if (existingCourse) {
      slug = `${baseSlug}-${Date.now()}`;
    }

    // Create course
    return this.prisma.course.create({
      data: {
        title: data.title,
        slug,
        subtitle: data.subtitle,
        description: data.description,
        status: "DRAFT",
        categoryId: data.categoryId,
        level: data.level,
        creatorId,
      },
    });
  }

  /**
   * Update an existing course
   * @param id - Course ID
   * @param data - Update data
   * @returns Updated course
   * @throws BadRequestException if validation fails
   * @throws NotFoundException if course not found
   */
  async update(id: string, data: UpdateCourseDto): Promise<Course> {
    // Validate update data
    const validationResult = await this.validationService.validateUpdate(
      id,
      data,
    );

    if (!validationResult.isValid) {
      throw new BadRequestException({
        message: ERROR_MESSAGES.INVALID_UPDATE,
        details: validationResult.errors,
      });
    }

    // Create update data object
    const updateData = createCourseUpdateData(data);

    // Update slug if title changed
    if (data.title) {
      const baseSlug = createCourseSlug(data.title);
      let slug = baseSlug;

      const slugExists = await this.prisma.course.findFirst({
        where: { slug, id: { not: id } },
      });

      if (slugExists) {
        slug = `${baseSlug}-${Date.now()}`;
      }

      updateData.slug = slug;
    }

    // Execute transaction to update course
    return this.prisma.$transaction(async (tx) => {
      const updatedCourse = await tx.course.update({
        where: { id },
        data: updateData,
      });

      // Update content update timestamp if content fields were updated
      if (hasContentUpdates(data)) {
        await tx.course.update({
          where: { id },
          data: { lastContentUpdateAt: new Date() },
        });
      }

      return updatedCourse;
    });
  }

  /**
   * Soft delete a course
   * @param id - Course ID
   * @returns Deleted course
   * @throws NotFoundException if course not found
   */
  async remove(id: string): Promise<Course> {
    // First verify course exists
    await this.getCourseOrThrow(id);

    // Soft delete
    return this.prisma.course.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  /**
   * Hard delete a course
   * @param id - Course ID
   * @returns Deleted course
   * @throws NotFoundException if course not found
   * @throws ConflictException if course has enrollments
   */
  async hardDelete(id: string): Promise<Course> {
    // First verify course exists
    await this.getCourseOrThrow(id);

    // Check for enrollments
    const enrollmentsCount = await this.prisma.enrollment.count({
      where: { courseId: id },
    });

    if (enrollmentsCount > 0) {
      throw new BadRequestException(ERROR_MESSAGES.DELETE_WITH_ENROLLMENTS);
    }

    // Hard delete
    return this.prisma.course.delete({
      where: { id },
    });
  }

  /**
   * Helper to get course or throw error
   * @param id - Course ID
   * @returns Course
   * @throws NotFoundException if course not found
   */
  private async getCourseOrThrow(id: string): Promise<Course> {
    const course = await this.prisma.course.findUnique({
      where: { id, deletedAt: null },
    });

    if (!course) {
      throw new NotFoundException(
        ERROR_MESSAGES.COURSE_NOT_FOUND.replace("%s", id),
      );
    }

    return course;
  }
}
