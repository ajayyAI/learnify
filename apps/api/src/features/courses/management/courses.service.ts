import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { ContentState, Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import {
  CreateCourseDto,
  UpdateCourseDto,
  UpdateInstructorsArrayDto,
} from "./dto/course.dto";
import { CourseInstructorService } from "./services/course-instructors.service";
import { CoursePublishService } from "./services/course-publish.service";
import { CourseUpdateService } from "./services/course-update.service";
import { SlugService } from "./services/slug.service";
import {
  CourseIncludes,
  CourseQueryParams,
  CourseQueryResult,
  CourseWithInstructors,
} from "./types/course.types";

@Injectable()
export class CoursesService {
  private readonly logger = new Logger(CoursesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly slugService: SlugService,
    private readonly courseUpdateService: CourseUpdateService,
    private readonly coursePublishService: CoursePublishService,
    private readonly courseInstructorService: CourseInstructorService,
  ) {}

  async create(dto: CreateCourseDto): Promise<CourseWithInstructors> {
    const slug = await this.slugService.ensureUniqueSlug(dto.title);

    try {
      const course = await this.prisma.course.create({
        data: {
          slug,
          title: dto.title,
          categoryId: dto.categoryId,
          status: ContentState.DRAFT,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        include: CourseIncludes,
      });

      this.logger.debug(`Created course: ${course.id}`, {
        courseId: course.id,
        slug: course.slug,
        status: course.status,
      });

      return course;
    } catch (error) {
      this.logger.error(`Failed to create course: ${error.message}`, {
        error: error.stack,
        title: dto.title,
        categoryId: dto.categoryId,
      });
      throw new BadRequestException(
        `Failed to create course: ${error.message}`,
      );
    }
  }

  async findAll(params: CourseQueryParams): Promise<CourseQueryResult> {
    const { skip, take, status, categoryId } = params;

    const where: Prisma.CourseWhereInput = {
      deletedAt: null,
      ...(status && { status }),
      ...(categoryId && { categoryId }),
    };

    const [items, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        skip,
        take,
        include: CourseIncludes,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.course.count({ where }),
    ]);

    const transformedItems = items.map((course) => ({
      ...course,
      enrollmentCount: course._count.enrollments,
      reviews: course._count.reviews,
      _count: undefined,
    }));

    return {
      items: transformedItems,
      meta: {
        total,
        skip,
        take,
      },
    };
  }

  async findOne(id: string): Promise<CourseWithInstructors> {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: CourseIncludes,
    });

    if (!course) {
      throw new BadRequestException(`Course with ID ${id} not found`);
    }

    return course;
  }

  async findOnePublic(id: string): Promise<CourseWithInstructors> {
    const course = await this.prisma.course.findFirst({
      where: {
        id,
        status: ContentState.PUBLISHED,
        deletedAt: null,
      },
      include: CourseIncludes,
    });

    if (!course) {
      throw new BadRequestException(`Course with ID ${id} not found`);
    }

    return course;
  }

  async update(
    id: string,
    dto: UpdateCourseDto,
  ): Promise<CourseWithInstructors> {
    return await this.courseUpdateService.updateCourse(id, dto);
  }

  async updateInstructors(
    id: string,
    dto: UpdateInstructorsArrayDto,
  ): Promise<CourseWithInstructors> {
    return await this.courseInstructorService.updateCourseInstructors(id, dto);
  }

  async remove(id: string): Promise<CourseWithInstructors> {
    const course = await this.findOne(id);

    if (course.status === ContentState.PUBLISHED) {
      throw new BadRequestException("Cannot remove a published course");
    }

    if (course.deletedAt) {
      throw new BadRequestException("Course already deleted");
    }

    try {
      await this.prisma.course.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          status: ContentState.ARCHIVED,
          updatedAt: new Date(),
        },
      });

      return course;
    } catch (error) {
      this.logger.error(
        `Failed to delete course: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException(
        `Failed to delete course: ${error.message}`,
      );
    }
  }

  async publish(id: string): Promise<CourseWithInstructors> {
    return await this.coursePublishService.publish(id);
  }

  async unpublish(id: string): Promise<CourseWithInstructors> {
    return await this.coursePublishService.unpublish(id);
  }
}
