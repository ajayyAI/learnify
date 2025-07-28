import { BaseRepository } from '@/core/repositories/base.repository';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Course } from '@prisma/client';
import slugify from 'slugify';
import { CreateCourseDto } from '../dto';

/**
 * Service for handling admin course management operations (create, delete)
 */
@Injectable()
export class CourseManagementService extends BaseRepository {
  constructor(private prisma: PrismaService) {
    super('CourseManagementService');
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
        `Category with ID '${data.categoryId}' not found`,
      );
    }

    // Create slug from title
    const baseSlug = this.createCourseSlug(data.title);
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
        categoryId: data.categoryId,
        level: data.level,
        creatorId,
      },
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
   * @throws BadRequestException if course has enrollments
   */
  async hardDelete(id: string): Promise<Course> {
    // First verify course exists
    await this.getCourseOrThrow(id);

    // Check for enrollments
    const enrollmentsCount = await this.prisma.enrollment.count({
      where: { courseId: id },
    });

    if (enrollmentsCount > 0) {
      throw new BadRequestException(
        'Cannot delete a course that has enrollments. Use soft delete instead.',
      );
    }

    // Hard delete
    return this.prisma.course.delete({
      where: { id },
    });
  }

  /**
   * Creates a slug from a course title
   * @param title - Course title
   * @returns Slugified string
   */
  private createCourseSlug(title: string): string {
    return slugify(title.trim(), { lower: true, strict: true });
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
      throw new NotFoundException(`Course with ID '${id}' not found`);
    }

    return course;
  }
}
