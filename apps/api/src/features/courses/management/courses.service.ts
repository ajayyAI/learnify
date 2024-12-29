import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
} from "@nestjs/common";
import { CourseStatus, Prisma, UserRole } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { TUser } from "src/shared/types/user.types";
import { CreateCourseDto } from "./dto/create-course.dto";
import { UpdateCourseDto } from "./dto/update-course.dto";
import { CoursePublishService } from "./services/course-publish.service";
import { CourseUpdateService } from "./services/course-update.service";
import { CourseValidationService } from "./services/course-validation.service";
import { SlugService } from "./services/slug.service";

@Injectable()
export class CoursesService {
  private readonly logger = new Logger(CoursesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: CourseValidationService,
    private readonly updateService: CourseUpdateService,
    private readonly publishService: CoursePublishService,
    private readonly slugService: SlugService,
  ) {}

  async create(dto: CreateCourseDto, user: TUser) {
    this.logger.log(`Creating course for instructor ${user.id}`);

    try {
      // Validate instructor
      if (dto.instructorId && user.role !== UserRole.ADMIN) {
        throw new BadRequestException(
          "Only admins can create courses for other instructors",
        );
      }

      if (dto.instructorId && user.role === UserRole.ADMIN) {
        await this.validationService.validateInstructor(dto.instructorId);
      }

      // Generate a base slug
      const slug = await this.slugService.ensureUniqueSlug(dto.title);

      // Validate category
      await this.validationService.validateCategory(Number(dto.categoryId));

      // Create course with provided or default instructor
      const course = await this.prisma.course.create({
        data: {
          instructorId: dto?.instructorId ?? user.id,
          title: dto.title,
          slug,
          description: dto.description,
          categoryId: dto.categoryId,
          whatYouLearn: dto.whatYouLearn,
          requirements: dto.requirements,
          price: dto.price,
          discountedPrice: dto.discountedPrice,
          language: dto.language,
          level: dto.level,
          estimatedDuration: dto.estimatedDuration,
        },
        include: {
          category: true,
          instructor: {
            select: {
              id: true,
              name: true,
              image: true,
            },
          },
        },
      });

      return course;
    } catch (error) {
      this.logger.error(`Error creating course: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    status?: CourseStatus;
    categoryId?: number;
    instructorId?: string;
  }) {
    const { skip, take, status, categoryId, instructorId } = params;

    const where: Prisma.CourseWhereInput = {
      deletedAt: null,
    };

    if (status) {
      where.status = status;
    }
    if (categoryId) {
      where.categoryId = categoryId;
    }
    if (instructorId) {
      where.instructorId = instructorId;
    }

    const [courses, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        skip,
        take,
        include: {
          instructor: {
            select: {
              id: true,
              name: true,
              image: true,
            },
          },
          category: true,
          _count: {
            select: {
              modules: {
                where: {
                  deletedAt: null,
                },
              },
              enrollments: true,
              reviews: true,
            },
          },
        },
      }),
      this.prisma.course.count({ where }),
    ]);

    return {
      items: courses,
      meta: {
        total,
        skip,
        take,
      },
    };
  }

  async findOne(id: string, user?: TUser) {
    this.logger.log(
      `Fetching course ${id} ${user ? `for user ${user.id}` : "for public"}`,
    );

    const where: Prisma.CourseWhereInput = {
      id,
      deletedAt: null,
    };

    // Apply visibility rules based on user role
    if (!user) {
      // Public access - only published courses
      where.status = CourseStatus.PUBLISHED;
    } else if (user.role === UserRole.INSTRUCTOR) {
      // Instructors can only see their own courses
      where.instructorId = user.id;
    }

    const course = await this.prisma.course.findFirst({
      where,
      include: {
        category: true,
        instructor: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
        modules: {
          where: { deletedAt: null },
          orderBy: { position: Prisma.SortOrder.asc },
          include: {
            chapters: {
              where: { deletedAt: null },
              select: {
                id: true,
                title: true,
                description: true,
                position: true,
              },
              orderBy: { position: Prisma.SortOrder.asc },
            },
          },
        },
        _count: {
          select: {
            enrollments: true,
            reviews: true,
          },
        },
      },
    });

    if (!course) {
      throw new BadRequestException("Course not found");
    }

    return course;
  }

  async update(id: string, user: TUser, dto: UpdateCourseDto) {
    this.logger.log(`Updating course ${id} by instructor ${user.id}`);

    try {
      const course = await this.validationService.validateCourseExists(
        id,
        user,
      );

      await this.validationService.validateCategory(Number(dto.categoryId));

      if (dto.thumbnailAssetId || dto.previewVideoAssetId) {
        await this.validationService.validateAssets(
          dto.thumbnailAssetId,
          dto.previewVideoAssetId,
        );
      }

      if (dto.price !== undefined || dto.discountedPrice !== undefined) {
        const newPrice = Number(dto.price ?? course.price);
        const newDiscountedPrice =
          dto.discountedPrice === null
            ? null
            : Number(dto.discountedPrice ?? course.discountedPrice);

        this.validationService.validatePricing(newPrice, newDiscountedPrice);
      }

      let slug: string | undefined;
      if (dto.title) {
        slug = await this.slugService.ensureUniqueSlug(dto.title);
      }

      const updateData = this.updateService.buildUpdateData(dto, slug);

      const updatedCourse = await this.updateService.updateCourse(
        id,
        updateData,
      );

      this.logger.log(`Successfully updated course ${id}`);
      return updatedCourse;
    } catch (error) {
      this.logger.error(
        `Error updating course ${id}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async updateInstructor(id: string, newInstructorId: string, user: TUser) {
    this.logger.log(
      `Updating instructor for course ${id} to ${newInstructorId} by admin ${user.id}`,
    );

    try {
      // Ensure user is admin
      if (user.role !== UserRole.ADMIN) {
        throw new ForbiddenException(
          "Only admins can update course instructor",
        );
      }

      // Validate course exists
      const course = await this.prisma.course.findUnique({
        where: { id, deletedAt: null },
        include: {
          instructor: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      if (!course) {
        throw new BadRequestException("Course not found");
      }

      // Validate new instructor exists and is an instructor
      await this.validationService.validateInstructor(newInstructorId);

      // Don't update if it's the same instructor
      if (course.instructorId === newInstructorId) {
        throw new BadRequestException(
          "New instructor is same as current instructor",
        );
      }

      // Update the course with new instructor
      const updatedCourse = await this.prisma.course.update({
        where: { id },
        data: { instructorId: newInstructorId },
        include: {
          category: true,
          instructor: {
            select: {
              id: true,
              name: true,
              image: true,
            },
          },
        },
      });

      this.logger.log(
        `Successfully updated instructor for course ${id} from ${course.instructor.name} to ${updatedCourse.instructor.name}`,
      );

      return updatedCourse;
    } catch (error) {
      this.logger.error(
        `Error updating instructor for course ${id}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async remove(id: string, user: TUser) {
    this.logger.log(`Removing course ${id} by instructor ${user.id}`);

    try {
      await this.validationService.validateCourseExists(id, user);

      const now = new Date();
      await this.prisma.$transaction([
        // Soft delete all chapters in the course
        this.prisma.chapter.updateMany({
          where: {
            module: {
              courseId: id,
            },
            deletedAt: null,
          },
          data: { deletedAt: now },
        }),
        // Soft delete all modules in the course
        this.prisma.module.updateMany({
          where: {
            courseId: id,
            deletedAt: null,
          },
          data: { deletedAt: now },
        }),
        // Soft delete the course
        this.prisma.course.update({
          where: { id },
          data: { deletedAt: now },
        }),
      ]);

      this.logger.log(`Successfully removed course ${id}`);
    } catch (error) {
      this.logger.error(
        `Error removing course ${id}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async publish(id: string, user: TUser) {
    return await this.publishService.publish(id, user);
  }

  async unpublish(id: string, user: TUser) {
    return await this.publishService.unpublish(id, user);
  }
}
