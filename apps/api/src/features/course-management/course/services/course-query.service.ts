import { AppConfigService } from "@/core/config/config.service";
import { BaseRepository } from "@/core/repositories/base.repository";
import { getThumbnailUrl } from "@/infrastructure/assets/asset-url.utils";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, NotFoundException } from "@nestjs/common";
import {
  ContentType,
  Prisma,
  Course as PrismaCourse,
  PublishStatus,
} from "@prisma/client";
import {
  CourseWithRelations,
  PaginatedResponse,
  TransformedCourse,
} from "@learnify/types";
import { ERROR_MESSAGES, INCLUDE_OPTIONS } from "../constants/course.constants";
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
  async findAll(
    params: CourseQueryDto,
  ): Promise<PaginatedResponse<PrismaCourse>> {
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

    query.select = INCLUDE_OPTIONS.BASIC_SELECT;

    const items = await this.prisma.course.findMany(query);
    const formattedItems = items.map((item) =>
      formatCourseForPresentation(item, this.formatterOptions),
    );

    this.logger.debug(`Found ${total} courses matching query criteria`);

    return this.createPaginatedResult(formattedItems, total, { skip, take });
  }

  /**
   * Find course by ID
   * @param id - Course ID
   * @param includeRelations - Whether to include related data
   * @returns Course object
   * @throws NotFoundException if course not found
   */
  async findById(id: string, includeRelations = false): Promise<PrismaCourse> {
    const course = await this.prisma.course.findUnique({
      where: { id, deletedAt: null },
      include: includeRelations ? INCLUDE_OPTIONS.DETAILED : undefined,
    });

    if (!course) {
      this.logger.warn(ERROR_MESSAGES.COURSE_NOT_FOUND, id);
      throw new NotFoundException(
        ERROR_MESSAGES.COURSE_NOT_FOUND.replace("%s", id),
      );
    }

    return formatCourseForPresentation(course, this.formatterOptions);
  }

  /**
   * Find a course by its slug
   * @param slug - Course slug
   * @param includeRelations - Whether to include related data (chapters, lessons, etc.)
   * @returns Course data with optional relations and metadata
   * @throws NotFoundException if course not found
   */
  async findBySlug(
    slug: string,
    includeRelations = false,
  ): Promise<CourseWithRelations | TransformedCourse> {
    const baseSelect: Prisma.CourseSelect = {
      id: true,
      title: true,
      subtitle: true,
      description: true,
      slug: true,
      status: true,
      price: true,
      salePrice: true,
      language: true,
      level: true,
      durationSeconds: true,
      averageRating: true,
      reviewCount: true,
      enrollmentCount: true,
      lastContentUpdateAt: true,
      learningObjectives: true,
      prerequisites: true,
      lessonCount: true,
      salePriceEndDate: true,
      category: {
        select: {
          id: true,
          name: true,
        },
      },
    };

    // Define the query
    const query: Prisma.CourseFindUniqueArgs = {
      where: { slug, deletedAt: null },
      select: baseSelect,
    };

    // Add relations if requested
    if (includeRelations) {
      query.select = {
        ...baseSelect,
        instructors: {
          select: {
            instructor: {
              select: {
                id: true,
                name: true,
                image: true,
                headline: true,
                bio: true,
              },
            },
          },
        },
        thumbnail: {
          select: {
            id: true,
            objectKey: true,
          },
        },
        promoVideo: {
          select: {
            id: true,
            muxPlaybackId: true,
          },
        },
        chapters: {
          where: {
            lessons: {
              some: {
                status: PublishStatus.PUBLISHED,
              },
            },
          },
          orderBy: {
            displayOrder: "asc",
          },
          select: {
            id: true,
            title: true,
            description: true,
            displayOrder: true,
            lessons: {
              where: {
                status: PublishStatus.PUBLISHED,
              },
              orderBy: {
                displayOrder: "asc",
              },
              select: {
                id: true,
                title: true,
                description: true,
                displayOrder: true,
                durationSeconds: true,
                isFreePreview: true,
                contentType: true,
              },
            },
          },
        },
      };
    }

    // Execute the query
    const course = (await this.prisma.course.findUnique(
      query,
    )) as unknown as CourseWithRelations;

    if (!course) {
      this.logger.warn(ERROR_MESSAGES.COURSE_SLUG_NOT_FOUND, slug);
      throw new NotFoundException(
        ERROR_MESSAGES.COURSE_SLUG_NOT_FOUND.replace("%s", slug),
      );
    }

    // Return basic course data if relations are not requested
    if (!includeRelations) {
      return course;
    }

    // Process the course data with relations
    const transformedCourse: TransformedCourse = {
      ...course,
      chapters: course.chapters || [],
    };

    // Process thumbnail URL
    if (transformedCourse.thumbnail) {
      transformedCourse.thumbnailUrl = getThumbnailUrl(
        transformedCourse.thumbnail,
        this.configService,
      );
      transformedCourse.thumbnail = undefined;
    }

    // Get counts directly from the database for better performance
    const [chapterCount, videoLessonData, documentLessonCount] =
      await Promise.all([
        // Count chapters
        this.prisma.courseChapter.count({
          where: { courseId: course.id },
        }),

        // Get video lesson count and total duration in one query
        this.prisma.lesson.aggregate({
          where: {
            chapter: { courseId: course.id },
            contentType: ContentType.VIDEO,
          },
          _count: true,
          _sum: {
            durationSeconds: true,
          },
        }),

        // Count document lessons
        this.prisma.lesson.count({
          where: {
            chapter: { courseId: course.id },
            contentType: ContentType.DOCUMENT,
          },
        }),
      ]);

    // Add calculated metadata from database queries
    transformedCourse.chapterCount = chapterCount;
    transformedCourse.videoLessonCount = videoLessonData._count || 0;
    transformedCourse.documentLessonCount = documentLessonCount;
    transformedCourse.totalVideoSeconds =
      videoLessonData._sum?.durationSeconds || 0;

    return transformedCourse;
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
