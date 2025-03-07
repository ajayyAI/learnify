import { BaseRepository } from "@/core/repositories/base.repository";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Course, CourseLevel, Prisma, PublishStatus } from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import slugify from "slugify";
import { CourseQueryDto, CreateCourseDto, UpdateCourseDto } from "./dto";
import { CourseValidationService } from "./services/validation.service";

@Injectable()
export class CourseRepository extends BaseRepository {
  constructor(
    private prisma: PrismaService,
    private courseValidationService: CourseValidationService,
  ) {
    super("CourseRepository");
  }

  async create(data: CreateCourseDto, creatorId: string): Promise<Course> {
    const categoryExists = await this.prisma.category.findUnique({
      where: { id: data.categoryId },
    });

    if (!categoryExists) {
      throw new NotFoundException(
        `Category with ID '${data.categoryId}' not found`,
      );
    }

    const baseSlug = slugify(data.title, { lower: true, strict: true });
    let slug = baseSlug;

    const existingCourse = await this.prisma.course.findUnique({
      where: { slug },
    });

    if (existingCourse) {
      slug = `${baseSlug}-${Date.now()}`;
    }

    return this.prisma.course.create({
      data: {
        title: data.title,
        slug,
        subtitle: data.subtitle,
        description: data.description,
        status: PublishStatus.DRAFT,
        categoryId: data.categoryId,
        level: data.level,
        creatorId,
      },
    });
  }

  async findAll(params: CourseQueryDto): Promise<PaginatedResponse<Course>> {
    const {
      skip,
      take,
      orderByField,
      orderByDirection,
      categoryId,
      creatorId,
      level,
      status,
      searchTerm,
      includeRelations,
    } = params;

    const where = this.buildCourseWhereConditions({
      categoryId,
      creatorId,
      level,
      status,
      searchTerm,
    });

    const total = await this.prisma.course.count({ where });

    const query: Prisma.CourseFindManyArgs = {
      where,
      skip,
      take,
      orderBy: { [orderByField]: orderByDirection },
    };

    if (includeRelations) {
      query.include = this.getCourseIncludeOptions();
    }

    const items = await this.prisma.course.findMany(query);

    return this.createPaginatedResult(items, total, { skip, take });
  }

  private buildCourseWhereConditions({
    categoryId,
    creatorId,
    level,
    status,
    searchTerm,
  }: {
    categoryId?: string;
    creatorId?: string;
    level?: CourseLevel;
    status?: PublishStatus;
    searchTerm?: string;
  }): Prisma.CourseWhereInput {
    const where: Prisma.CourseWhereInput = {
      deletedAt: null,
    };

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (creatorId) {
      where.creatorId = creatorId;
    }

    if (level) {
      where.level = level;
    }

    if (status) {
      where.status = status;
    } else {
      where.status = PublishStatus.PUBLISHED;
    }

    if (searchTerm) {
      where.OR = [
        { title: { contains: searchTerm, mode: "insensitive" } },
        { subtitle: { contains: searchTerm, mode: "insensitive" } },
        { description: { contains: searchTerm, mode: "insensitive" } },
      ];
    }

    return where;
  }

  private getCourseIncludeOptions(): Prisma.CourseInclude {
    return {
      category: true,
      creator: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          headline: true,
        },
      },
      thumbnail: true,
    };
  }

  async findById(id: string, includeRelations = false): Promise<Course> {
    const course = await this.prisma.course.findUnique({
      where: { id, deletedAt: null },
      include: includeRelations
        ? {
            category: true,
            creator: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
                headline: true,
                bio: true,
              },
            },
            instructors: {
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
            },
            thumbnail: true,
            promoVideo: true,
            chapters: {
              orderBy: { displayOrder: "asc" },
              include: {
                lessons: {
                  orderBy: { displayOrder: "asc" },
                  include: {
                    mediaAsset: true,
                  },
                },
              },
            },
          }
        : undefined,
    });

    if (!course) {
      throw new NotFoundException(`Course with ID '${id}' not found`);
    }

    return course;
  }

  async findBySlug(slug: string, includeRelations = false): Promise<Course> {
    const course = await this.prisma.course.findUnique({
      where: { slug, deletedAt: null },
      include: includeRelations
        ? {
            category: true,
            creator: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
                headline: true,
                bio: true,
              },
            },
            instructors: {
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
            },
            thumbnail: true,
            promoVideo: true,
            chapters: {
              orderBy: { displayOrder: "asc" },
              include: {
                lessons: {
                  orderBy: { displayOrder: "asc" },
                  include: {
                    mediaAsset: true,
                  },
                },
              },
            },
          }
        : undefined,
    });

    if (!course) {
      throw new NotFoundException(`Course with slug '${slug}' not found`);
    }

    return course;
  }

  // biome-ignore  lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  async update(id: string, data: UpdateCourseDto): Promise<Course> {
    const validationResult =
      await this.courseValidationService.validateForUpdate(id, data);

    if (!validationResult.isValid) {
      throw new BadRequestException({
        message: "Invalid course update data",
        details: validationResult.errors,
      });
    }
    const updateData: Prisma.CourseUpdateInput = {};

    if (data.categoryId) {
      updateData.category = { connect: { id: data.categoryId } };
    }

    if (data.title) {
      const sanitizedTitle = data.title.trim();
      updateData.title = sanitizedTitle;

      const baseSlug = slugify(sanitizedTitle, { lower: true, strict: true });
      let slug = baseSlug;

      const slugExists = await this.prisma.course.findFirst({
        where: { slug, id: { not: id } },
      });

      if (slugExists) {
        slug = `${baseSlug}-${Date.now()}`;
      }

      updateData.slug = slug;
    }

    if (data.subtitle) updateData.subtitle = data.subtitle.trim();
    if (data.description) updateData.description = data.description.trim();

    if (data.thumbnailId)
      updateData.thumbnail = { connect: { id: data.thumbnailId } };
    if (data.promoVideoId)
      updateData.promoVideo = { connect: { id: data.promoVideoId } };

    if (data.level) updateData.level = data.level;
    if (data.learningObjectives)
      updateData.learningObjectives = data.learningObjectives;
    if (data.prerequisites) updateData.prerequisites = data.prerequisites;
    if (data.language) updateData.language = data.language;

    if (data.price) updateData.price = new Prisma.Decimal(data.price);
    if (data.salePrice)
      updateData.salePrice = new Prisma.Decimal(data.salePrice);
    if (data.salePriceEndDate)
      updateData.salePriceEndDate = data.salePriceEndDate;

    updateData.updatedAt = new Date();

    return this.prisma.$transaction(async (tx) => {
      const updatedCourse = await tx.course.update({
        where: { id },
        data: updateData,
      });

      const contentFieldsUpdated =
        data.title ||
        data.subtitle ||
        data.description ||
        data.thumbnailId ||
        data.promoVideoId ||
        data.learningObjectives ||
        data.prerequisites;

      if (contentFieldsUpdated) {
        await tx.course.update({
          where: { id },
          data: { lastContentUpdateAt: new Date() },
        });
      }

      return updatedCourse;
    });
  }

  async remove(id: string): Promise<Course> {
    await this.findById(id);

    return this.prisma.course.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async hardDelete(id: string): Promise<Course> {
    await this.findById(id);

    const enrollmentsCount = await this.prisma.enrollment.count({
      where: { courseId: id },
    });

    if (enrollmentsCount > 0) {
      throw new ConflictException(
        "Cannot delete a course that has enrollments. Use soft delete instead.",
      );
    }

    return this.prisma.course.delete({
      where: { id },
    });
  }

  async addInstructor(
    courseId: string,
    instructorId: string,
    isFeatured = false,
    canEdit = false,
  ): Promise<void> {
    await this.findById(courseId);

    const user = await this.prisma.user.findUnique({
      where: { id: instructorId },
    });

    if (!user) {
      throw new NotFoundException(`User with ID '${instructorId}' not found`);
    }

    const maxOrderResult = await this.prisma.courseInstructor.findFirst({
      where: { courseId },
      orderBy: { displayOrder: "desc" },
      select: { displayOrder: true },
    });

    const displayOrder = maxOrderResult ? maxOrderResult.displayOrder + 1 : 0;

    await this.prisma.courseInstructor.create({
      data: {
        courseId,
        instructorId,
        isFeatured,
        canEdit,
        displayOrder,
      },
    });
  }

  async removeInstructor(
    courseId: string,
    instructorId: string,
  ): Promise<void> {
    const relation = await this.prisma.courseInstructor.findUnique({
      where: { courseId_instructorId: { courseId, instructorId } },
    });

    if (!relation) {
      throw new NotFoundException(
        `Instructor with ID '${instructorId}' is not assigned to course with ID '${courseId}'`,
      );
    }

    await this.prisma.courseInstructor.delete({
      where: { courseId_instructorId: { courseId, instructorId } },
    });
  }

  async publishCourse(id: string): Promise<Course> {
    this.logger.log(`Attempting to publish course with ID: ${id}`);

    const course = await this.prisma.course.findUnique({
      where: { id, deletedAt: null },
      include: {
        chapters: {
          include: {
            lessons: {
              include: {
                mediaAsset: true,
                quiz: true,
                assignment: true,
              },
            },
          },
        },
        thumbnail: true,
        promoVideo: true,
        category: true,
        instructors: {
          include: {
            instructor: true,
          },
        },
      },
    });

    if (!course) {
      this.logger.error(`Course with ID '${id}' not found for publishing`);
      throw new NotFoundException(`Course with ID '${id}' not found`);
    }

    if (course.status === PublishStatus.PUBLISHED) {
      this.logger.log(`Course ${id} is already published, no action needed`);
      return course;
    }

    if (course.status === PublishStatus.ARCHIVED) {
      this.logger.error(`Cannot publish archived course ${id}`);
      throw new ConflictException(
        "Cannot publish an archived course. Restore it to draft status first.",
      );
    }

    this.logger.log(`Validating course ${id} for publishing`);
    const validationResult =
      await this.courseValidationService.validateForPublish(course);

    if (!validationResult.isValid) {
      this.logger.error(
        `Course ${id} failed publication validation with ${validationResult.errors.length} errors`,
        { errors: validationResult.errors },
      );

      throw new BadRequestException({
        message:
          "Course cannot be published due to missing or invalid requirements",
        details: validationResult.errors,
      });
    }

    try {
      this.logger.log(`Calculating metrics for course ${id}`);
      const { totalDurationSeconds, totalLessonCount } =
        await this.courseValidationService.calculateCourseMetrics(id);

      return await this.prisma.$transaction(async (tx) => {
        const publishedCourse = await tx.course.update({
          where: { id },
          data: {
            status: PublishStatus.PUBLISHED,
            publishedAt: new Date(),
            lastContentUpdateAt: new Date(),
            durationSeconds: totalDurationSeconds,
            lessonCount: totalLessonCount,
          },
        });

        await tx.lesson.updateMany({
          where: {
            chapter: { courseId: id },
            status: { not: PublishStatus.PUBLISHED },
          },
          data: {
            status: PublishStatus.PUBLISHED,
            publishedAt: new Date(),
          },
        });

        this.logger.log(
          `Successfully published course ${id} with ${totalLessonCount} lessons`,
        );
        return publishedCourse;
      });
    } catch (error) {
      this.logger.error(`Failed to publish course ${id}`, { error });
      throw new BadRequestException(
        `Failed to publish course: ${error.message || "Unknown error"}`,
      );
    }
  }

  async unpublishCourse(id: string): Promise<Course> {
    this.logger.log(`Attempting to unpublish course with ID: ${id}`);

    const course = await this.prisma.course.findUnique({
      where: { id, deletedAt: null },
      include: {
        enrollments: {
          where: { status: "ACTIVE" },
          take: 1,
        },
        payments: {
          where: { status: "PENDING" },
          take: 1,
        },
      },
    });

    if (!course) {
      this.logger.error(`Course with ID '${id}' not found for unpublishing`);
      throw new NotFoundException(`Course with ID '${id}' not found`);
    }

    if (course.status === PublishStatus.DRAFT) {
      this.logger.log(
        `Course ${id} is already in DRAFT status, no action needed`,
      );
      return course;
    }

    if (course.status === PublishStatus.ARCHIVED) {
      this.logger.error(`Cannot unpublish archived course ${id}`);
      throw new ConflictException(
        "Course is already archived. Cannot unpublish an archived course.",
      );
    }

    this.logger.log(`Validating course ${id} for unpublishing`);
    const validationResult =
      await this.courseValidationService.validateForUnpublish(id);

    if (!validationResult.isValid) {
      this.logger.error(
        `Course ${id} failed unpublish validation with ${validationResult.errors.length} errors`,
        { errors: validationResult.errors },
      );

      throw new ConflictException({
        message: "Cannot unpublish a course with active dependencies",
        details: validationResult.errors,
      });
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const unpublishedCourse = await tx.course.update({
          where: { id },
          data: {
            status: PublishStatus.DRAFT,
            // ** Don't clear publishedAt as we want to maintain this historical data ** //
          },
        });

        this.logger.log(`Successfully unpublished course ${id}`);
        return unpublishedCourse;
      });
    } catch (error) {
      this.logger.error(`Failed to unpublish course ${id}`, { error });
      throw new BadRequestException(
        `Failed to unpublish course: ${error.message || "Unknown error"}`,
      );
    }
  }

  async archiveCourse(id: string): Promise<Course> {
    this.logger.log(`Attempting to archive course with ID: ${id}`);

    const course = await this.prisma.course.findUnique({
      where: { id, deletedAt: null },
    });

    if (!course) {
      this.logger.error(`Course with ID '${id}' not found for archiving`);
      throw new NotFoundException(`Course with ID '${id}' not found`);
    }

    if (course.status === PublishStatus.ARCHIVED) {
      this.logger.log(`Course ${id} is already archived, no action needed`);
      return course;
    }

    this.logger.log(`Validating course ${id} for archiving`);
    const validationResult =
      await this.courseValidationService.validateForArchive(id);

    if (!validationResult.isValid) {
      this.logger.error(
        `Course ${id} failed archive validation with ${validationResult.errors.length} errors`,
        { errors: validationResult.errors },
      );

      throw new ConflictException({
        message: "Cannot archive course due to active dependencies",
        details: validationResult.errors,
      });
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const archivedCourse = await tx.course.update({
          where: { id },
          data: {
            status: PublishStatus.ARCHIVED,
          },
        });

        this.logger.log(`Successfully archived course ${id}`);
        return archivedCourse;
      });
    } catch (error) {
      this.logger.error(`Failed to archive course ${id}`, { error });
      throw new BadRequestException(
        `Failed to archive course: ${error.message || "Unknown error"}`,
      );
    }
  }

  async unarchiveCourse(id: string): Promise<Course> {
    this.logger.log(`Attempting to restore archived course with ID: ${id}`);

    const course = await this.prisma.course.findUnique({
      where: { id, deletedAt: null },
    });

    if (!course) {
      this.logger.error(
        `Course with ID '${id}' not found for restoring from archive`,
      );
      throw new NotFoundException(`Course with ID '${id}' not found`);
    }

    if (course.status !== PublishStatus.ARCHIVED) {
      this.logger.error(
        `Cannot restore non-archived course ${id} with status ${course.status}`,
      );
      throw new ConflictException("Only archived courses can be restored.");
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const restoredCourse = await tx.course.update({
          where: { id },
          data: {
            status: PublishStatus.DRAFT,
          },
        });

        this.logger.log(
          `Successfully restored course ${id} from archived state to draft`,
        );
        return restoredCourse;
      });
    } catch (error) {
      this.logger.error(`Failed to restore course ${id} from archive`, {
        error,
      });
      throw new BadRequestException(
        `Failed to restore course: ${error.message || "Unknown error"}`,
      );
    }
  }
}
