import { BaseRepository } from "@/core/repositories/base.repository";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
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

  async update(id: string, data: UpdateCourseDto): Promise<Course> {
    await this.findById(id);

    if (data.categoryId) {
      const categoryExists = await this.prisma.category.findUnique({
        where: { id: data.categoryId },
      });

      if (!categoryExists) {
        throw new NotFoundException(
          `Category with ID '${data.categoryId}' not found`,
        );
      }
    }

    const updateData: Prisma.CourseUpdateInput = { ...data };

    if (data.title) {
      const baseSlug = slugify(data.title, { lower: true, strict: true });
      let slug = baseSlug;

      const existingCourse = await this.prisma.course.findFirst({
        where: { slug, id: { not: id } },
      });

      if (existingCourse) {
        slug = `${baseSlug}-${Date.now()}`;
      }

      updateData.slug = slug;
    }

    if (data.status === PublishStatus.PUBLISHED) {
      updateData.publishedAt = new Date();
    }

    return this.prisma.course.update({
      where: { id },
      data: updateData,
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
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        chapters: {
          include: {
            lessons: true,
          },
        },
        thumbnail: true,
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID '${id}' not found`);
    }

    if (course.status === PublishStatus.PUBLISHED) {
      return course;
    }

    if (course.status === PublishStatus.ARCHIVED) {
      throw new ConflictException(
        "Cannot publish an archived course. Restore it first.",
      );
    }

    const validationResult =
      await this.courseValidationService.validateForPublish(course);

    if (!validationResult.isValid) {
      throw new ConflictException({
        message: "Course cannot be published due to missing requirements",
        details: validationResult.errors,
      });
    }

    const { totalDurationSeconds, totalLessonCount } =
      await this.courseValidationService.calculateCourseMetrics(id);

    return this.prisma.course.update({
      where: { id },
      data: {
        status: PublishStatus.PUBLISHED,
        publishedAt: new Date(),
        lastContentUpdateAt: new Date(),
        durationSeconds: totalDurationSeconds,
        lessonCount: totalLessonCount,
      },
    });
  }

  async unpublishCourse(id: string): Promise<Course> {
    const course = await this.prisma.course.findUnique({
      where: { id },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID '${id}' not found`);
    }

    if (course.status === PublishStatus.DRAFT) {
      return course;
    }

    if (course.status === PublishStatus.ARCHIVED) {
      throw new ConflictException(
        "Course is already archived. Cannot unpublish an archived course.",
      );
    }

    const validationResult =
      await this.courseValidationService.validateForUnpublish(id);

    if (!validationResult.isValid) {
      throw new ConflictException({
        message: "Cannot unpublish a course with active dependencies",
        details: validationResult.errors,
      });
    }

    return this.prisma.course.update({
      where: { id },
      data: {
        status: PublishStatus.DRAFT,
      },
    });
  }

  async archiveCourse(id: string): Promise<Course> {
    const course = await this.prisma.course.findUnique({
      where: { id },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID '${id}' not found`);
    }

    if (course.status === PublishStatus.ARCHIVED) {
      return course;
    }

    const validationResult =
      await this.courseValidationService.validateForArchive(id);

    if (!validationResult.isValid) {
      throw new ConflictException({
        message: "Cannot archive course due to active dependencies",
        details: validationResult.errors,
      });
    }

    return this.prisma.course.update({
      where: { id },
      data: {
        status: PublishStatus.ARCHIVED,
      },
    });
  }

  async unArchivedCourse(id: string): Promise<Course> {
    const course = await this.prisma.course.findUnique({
      where: { id },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID '${id}' not found`);
    }

    if (course.status !== PublishStatus.ARCHIVED) {
      throw new ConflictException("Only archived courses can be restored.");
    }

    return this.prisma.course.update({
      where: { id },
      data: {
        status: PublishStatus.DRAFT,
      },
    });
  }
}
