import { AppConfigService } from "@/core/config/config.service";
import { BaseRepository } from "@/core/repositories/base.repository";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, NotFoundException } from "@nestjs/common";
import { Course, Prisma } from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import {
  ERROR_MESSAGES,
  INCLUDE_OPTIONS,
  LOG_MESSAGES,
} from "../constants/course.constants";
import { CourseQueryDto } from "../dto";
import {
  CourseFormatterOptions,
  buildCourseWhereConditions,
  formatCourseForPresentation,
} from "../utils/course.utils";

/**
 * Service for handling course queries
 */
@Injectable()
export class CourseQueryService extends BaseRepository {
  private readonly formatterOptions: CourseFormatterOptions;

  constructor(
    private prisma: PrismaService,
    private configService: AppConfigService,
  ) {
    super("CourseQueryService");
    this.formatterOptions = { configService: this.configService };
  }

  /**
   * Find all courses with pagination
   * @param params - Query parameters
   * @returns Paginated course response
   */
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

    const where = buildCourseWhereConditions({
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
      query.include = INCLUDE_OPTIONS.BASIC;
    }

    const items = await this.prisma.course.findMany(query);
    const formattedItems = items.map((item) =>
      formatCourseForPresentation(item, this.formatterOptions),
    );

    return this.createPaginatedResult(formattedItems, total, { skip, take });
  }

  /**
   * Find course by ID
   * @param id - Course ID
   * @param includeRelations - Whether to include related data
   * @returns Course object
   * @throws NotFoundException if course not found
   */
  async findById(id: string, includeRelations = false): Promise<Course> {
    const course = await this.prisma.course.findUnique({
      where: { id, deletedAt: null },
      include: includeRelations ? INCLUDE_OPTIONS.DETAILED : undefined,
    });

    if (!course) {
      this.logger.warn(LOG_MESSAGES.COURSE_NOT_FOUND, id);
      throw new NotFoundException(
        ERROR_MESSAGES.COURSE_NOT_FOUND.replace("%s", id),
      );
    }

    return formatCourseForPresentation(course, this.formatterOptions);
  }

  /**
   * Find course by slug
   * @param slug - Course slug
   * @param includeRelations - Whether to include related data
   * @returns Course object
   * @throws NotFoundException if course not found
   */
  async findBySlug(slug: string, includeRelations = false): Promise<Course> {
    const course = await this.prisma.course.findUnique({
      where: { slug, deletedAt: null },
      include: includeRelations ? INCLUDE_OPTIONS.DETAILED : undefined,
    });

    if (!course) {
      this.logger.warn(ERROR_MESSAGES.COURSE_SLUG_NOT_FOUND, slug);
      throw new NotFoundException(
        ERROR_MESSAGES.COURSE_SLUG_NOT_FOUND.replace("%s", slug),
      );
    }

    return formatCourseForPresentation(course, this.formatterOptions);
  }

  /**
   * Check if course exists by ID
   * @param id - Course ID
   * @returns true if course exists, false otherwise
   */
  async existsById(id: string): Promise<boolean> {
    const count = await this.prisma.course.count({
      where: { id, deletedAt: null },
    });
    return count > 0;
  }

  /**
   * Check if course exists by slug
   * @param slug - Course slug
   * @returns true if course exists, false otherwise
   */
  async existsBySlug(slug: string): Promise<boolean> {
    const count = await this.prisma.course.count({
      where: { slug, deletedAt: null },
    });
    return count > 0;
  }

  /**
   * Count active enrollments for a course
   * @param courseId - Course ID
   * @returns Number of active enrollments
   */
  async countActiveEnrollments(courseId: string): Promise<number> {
    return await this.prisma.enrollment.count({
      where: {
        courseId,
        status: "ACTIVE",
      },
    });
  }

  /**
   * Count pending payments for a course
   * @param courseId - Course ID
   * @returns Number of pending payments
   */
  async countPendingPayments(courseId: string): Promise<number> {
    return await this.prisma.payment.count({
      where: {
        courseId,
        status: "PENDING",
      },
    });
  }
}
