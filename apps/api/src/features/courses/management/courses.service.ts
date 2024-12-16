import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
} from "@nestjs/common";
import { CourseStatus, Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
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

  async create(instructorId: string, dto: CreateCourseDto) {
    this.logger.log(`Creating course for instructor ${instructorId}`);

    try {
      // Generate a base slug
      const slug = await this.slugService.generateUniqueSlug(
        dto.title,
        instructorId,
      );

      // Validate category
      await this.validationService.validateCategory(Number(dto.categoryId));

      // Prepare course data
      const courseData: Prisma.CourseUncheckedCreateInput = {
        title: dto.title,
        description: dto.description,
        categoryId: Number(dto.categoryId),
        instructorId,
        slug, // Use the generated unique slug
        price: dto.price,
        discountedPrice: dto.discountedPrice ?? undefined,
        level: dto.level,
        whatYouLearn: dto.whatYouLearn || [],
        requirements: dto.requirements || [],
        language: dto.language,
        estimatedDuration: dto.estimatedDuration,
      };

      // Create course with built-in unique constraint handling
      const course = await this.prisma.course.create({
        data: courseData,
      });

      this.logger.log(`Successfully created course ${course.id}`);
      return course;
    } catch (error) {
      // Handle unique constraint violation
      if (error.code === "P2002") {
        throw new ConflictException("A course with this slug already exists");
      }

      this.logger.error(
        `Error creating course for instructor ${instructorId}: ${error.message}`,
        error.stack,
      );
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

  async findOne(id: string, instructorId: string) {
    const where: Prisma.CourseWhereInput = {
      id,
      deletedAt: null,
      instructorId,
    };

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

    if (course.instructorId !== instructorId) {
      throw new BadRequestException(
        "You are not authorized to update this course",
      );
    }

    return course;
  }

  async update(id: string, instructorId: string, dto: UpdateCourseDto) {
    this.logger.log(`Updating course ${id} by instructor ${instructorId}`);

    try {
      const course = await this.validationService.validateCourseExists(
        id,
        instructorId,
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
        slug = await this.slugService.generateUniqueSlug(
          dto.title,
          instructorId,
        );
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

  async remove(id: string, instructorId: string) {
    this.logger.log(`Removing course ${id} by instructor ${instructorId}`);

    try {
      await this.validationService.validateCourseExists(id, instructorId);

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

  async publish(id: string, instructorId: string) {
    return await this.publishService.publish(id, instructorId);
  }

  async unpublish(id: string, instructorId: string) {
    return await this.publishService.unpublish(id, instructorId);
  }
}
