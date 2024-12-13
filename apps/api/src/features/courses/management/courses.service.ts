import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  Chapter,
  Course,
  CourseLevel,
  CourseStatus,
  EnrollmentStatus,
  Module,
  Prisma,
} from "@prisma/client";
import slugify from "slugify";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { CreateCourseDto } from "./dto/create-course.dto";
import { UpdateCourseDto } from "./dto/update-course.dto";

// Types for course validation
type CourseChapter = Pick<
  Chapter,
  "id" | "title" | "videoAssetId" | "durationSeconds"
>;

type CourseModule = Pick<Module, "id" | "title"> & {
  chapters: CourseChapter[];
};

type CourseWithModules = Course & {
  modules: CourseModule[];
};

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(instructorId: string, dto: CreateCourseDto) {
    const slug = slugify(dto.title, { lower: true });

    // Check if slug exists for this instructor
    const existingCourse = await this.prisma.course.findUnique({
      where: {
        instructorId_slug: {
          instructorId,
          slug,
        },
      },
    });

    if (existingCourse) {
      throw new BadRequestException("Course with this title already exists");
    }

    const courseData: Prisma.CourseUncheckedCreateInput = {
      title: dto.title,
      description: dto.description,
      categoryId: dto.categoryId,
      level: dto.level,
      price: dto.price,
      slug,
      instructorId,
      status: CourseStatus.DRAFT,
      discountedPrice: dto.discountedPrice,
      whatYouLearn: dto.whatYouLearn,
      requirements: dto.requirements,
      language: dto.language,
      estimatedDuration: dto.estimatedDuration,
    };

    return await this.prisma.course.create({
      data: courseData,
    });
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
              modules: true,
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

  async findOne(id: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        instructor: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
        category: true,
        modules: {
          where: { deletedAt: null },
          orderBy: { position: "asc" },
          include: {
            chapters: {
              where: { deletedAt: null },
              orderBy: { position: "asc" },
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
      throw new NotFoundException("Course not found");
    }

    return course;
  }

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  async update(id: string, instructorId: string, dto: UpdateCourseDto) {
    const course = await this.prisma.course.findUnique({
      where: { id, deletedAt: null },
    });

    if (!course) {
      throw new NotFoundException("Course not found");
    }

    if (course.instructorId !== instructorId) {
      throw new BadRequestException(
        "You are not authorized to update this course",
      );
    }

    if (dto.categoryId) {
      const category = await this.prisma.courseCategory.findUnique({
        where: { id: dto.categoryId },
      });
      if (!category) {
        throw new BadRequestException("Invalid category ID");
      }
    }

    // Price and discount validation with more flexible checking
    if (dto.price !== undefined || dto.discountedPrice !== undefined) {
      // Convert Prisma.Decimal to number
      const currentPrice = Number(dto.price ?? course.price);
      const currentDiscountedPrice =
        dto.discountedPrice === null
          ? null
          : Number(dto.discountedPrice ?? course.discountedPrice);

      // If discounted price is set to a non-null value
      if (currentDiscountedPrice !== null) {
        if (currentDiscountedPrice >= currentPrice) {
          throw new BadRequestException(
            "Discounted price must be less than the regular price",
          );
        }

        // Ensure minimum discount percentage (at least 5%)
        const discountPercentage =
          ((currentPrice - currentDiscountedPrice) / currentPrice) * 100;
        if (discountPercentage < 5) {
          throw new BadRequestException(
            "Discount must be at least 5% of the regular price",
          );
        }
      }
    }

    let slug: string | undefined;
    if (dto.title) {
      slug = slugify(dto.title, { lower: true });

      // Check if new slug exists for this instructor
      const existingCourse = await this.prisma.course.findUnique({
        where: {
          instructorId_slug: {
            instructorId,
            slug,
          },
        },
      });

      if (existingCourse && existingCourse.id !== id) {
        throw new BadRequestException("Course with this title already exists");
      }
    }

    const updateData: Prisma.CourseUncheckedUpdateInput = {
      title: dto.title,
      description: dto.description,
      categoryId: dto.categoryId,
      level: dto.level as CourseLevel | undefined,
      price: dto.price,
      discountedPrice: dto.discountedPrice,
      whatYouLearn: dto.whatYouLearn,
      requirements: dto.requirements,
      language: dto.language,
      estimatedDuration: dto.estimatedDuration,
      ...(slug && { slug }),
    };

    // Remove undefined values
    for (const key of Object.keys(updateData)) {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    }

    return await this.prisma.course.update({
      where: { id },
      data: updateData,
    });
  }

  async remove(id: string, instructorId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id, deletedAt: null },
    });

    if (!course) {
      throw new NotFoundException("Course not found");
    }

    if (course.instructorId !== instructorId) {
      throw new BadRequestException(
        "You are not authorized to delete this course",
      );
    }

    return await this.prisma.course.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  private async validateCourseForPublishing(
    course: CourseWithModules,
  ): Promise<string[]> {
    const errors: string[] = [];

    // Validate required fields
    this.validateRequiredFields(course, errors);

    // Validate modules and chapters
    await this.validateModulesAndChapters(course, errors);

    // Validate price
    this.validatePrice(course, errors);

    // Validate media
    this.validateMedia(course, errors);

    return errors;
  }

  private validateRequiredFields(course: CourseWithModules, errors: string[]) {
    if (course.deletedAt !== null) {
      errors.push("Cannot publish a deleted course");
    }

    if (!course.title?.trim()) {
      errors.push("Course title is required");
    }
    if (!course.description?.trim()) {
      errors.push("Course description is required");
    }
    if (!course.categoryId) {
      errors.push("Course category is required");
    }
    if (!course.level) {
      errors.push("Course level is required");
    }
    if (!course.language?.trim()) {
      errors.push("Course language is required");
    }
    if (
      !Array.isArray(course.whatYouLearn) ||
      course.whatYouLearn.length === 0
    ) {
      errors.push("At least 1 learning outcome is required");
    }
    if (
      !Array.isArray(course.requirements) ||
      course.requirements.length === 0
    ) {
      errors.push("At least 1 course requirement is required");
    }
  }

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  private async validateModulesAndChapters(
    course: CourseWithModules,
    errors: string[],
  ) {
    if (!Array.isArray(course.modules) || course.modules.length === 0) {
      errors.push("At least one module is required");
      return;
    }

    let totalDuration = 0;
    let hasContent = false;

    for (const module of course.modules) {
      if (!module.title?.trim()) {
        errors.push("All modules must have a title");
      }

      if (!Array.isArray(module.chapters) || module.chapters.length === 0) {
        errors.push(`Module "${module.title}" must have at least one chapter`);
      } else {
        for (const chapter of module.chapters) {
          if (!chapter.title?.trim()) {
            errors.push("All chapters must have a title");
          }
          if (!chapter.videoAssetId) {
            errors.push(`Chapter "${chapter.title}" must have a video`);
          }
          if (chapter.durationSeconds) {
            totalDuration += chapter.durationSeconds;
            hasContent = true;
          }
        }
      }
    }

    if (!hasContent) {
      errors.push("Course must have at least one chapter with content");
    }

    // Update total duration if it doesn't match
    if (totalDuration !== course.estimatedDuration) {
      await this.prisma.course.update({
        where: { id: course.id },
        data: { estimatedDuration: totalDuration },
      });
    }
  }

  private convertToNumber(
    value: number | Prisma.Decimal | string | null,
  ): number | null {
    if (value === null) {
      return null;
    }

    if (value instanceof Prisma.Decimal) {
      return value.toNumber();
    }

    if (typeof value === "string") {
      return Number.parseFloat(value);
    }

    return value;
  }

  private isValidPrice(price: number | null): boolean {
    return price !== null && !Number.isNaN(price) && price >= 0;
  }

  private validatePrice(course: CourseWithModules, errors: string[]) {
    const price = this.convertToNumber(course.price);

    if (!this.isValidPrice(price)) {
      errors.push("Valid course price is required");
      return;
    }

    if (course.discountedPrice !== null) {
      const discountPrice = this.convertToNumber(course.discountedPrice);

      if (!this.isValidPrice(discountPrice)) {
        errors.push("Discount price must be a valid number");
        return;
      }

      // Safely compare prices, ensuring both are non-null
      if (discountPrice !== null && price !== null && discountPrice >= price) {
        errors.push("Discount price must be less than the course price");
      }
    }
  }
  private validateMedia(course: CourseWithModules, errors: string[]) {
    if (!course.thumbnailAssetId) {
      errors.push("Course thumbnail is required");
    }
    if (!course.previewVideoAssetId) {
      errors.push("Course preview video is required");
    }
  }

  async publish(id: string, instructorId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        modules: {
          include: {
            chapters: {
              select: {
                id: true,
                title: true,
                videoAssetId: true,
                durationSeconds: true,
              },
            },
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException("Course not found");
    }

    if (course.instructorId !== instructorId) {
      throw new BadRequestException(
        "You are not authorized to publish this course",
      );
    }

    // Validate all required fields and content
    const validationErrors = await this.validateCourseForPublishing(course);

    if (validationErrors.length > 0) {
      throw new BadRequestException({
        message: "Course cannot be published",
        errors: validationErrors,
      });
    }

    return await this.prisma.course.update({
      where: { id },
      data: {
        status: CourseStatus.PUBLISHED,
        publishedAt: new Date(),
      },
    });
  }

  async unpublish(id: string, instructorId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
    });

    if (!course) {
      throw new NotFoundException("Course not found");
    }

    if (course.instructorId !== instructorId) {
      throw new BadRequestException(
        "You are not authorized to unpublish this course",
      );
    }

    if (course.status !== CourseStatus.PUBLISHED) {
      throw new BadRequestException("Course is not currently published");
    }

    // Check if there are active enrollments
    const activeEnrollments = await this.prisma.enrollment.count({
      where: {
        courseId: id,
        status: EnrollmentStatus.ACTIVE,
      },
    });

    if (activeEnrollments > 0) {
      throw new BadRequestException(
        "Cannot unpublish course with active enrollments",
      );
    }

    return await this.prisma.course.update({
      where: { id },
      data: {
        status: CourseStatus.DRAFT,
        publishedAt: null,
      },
    });
  }
}
