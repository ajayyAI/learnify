import { AppConfigService } from '@/core/config/config.service';
import { BaseRepository } from '@/core/repositories/base.repository';
import {
  CourseWithRelations,
  PaginatedResponse,
  TransformedCourse,
} from '@/core/types';
import { getThumbnailUrl } from '@/core/utils/assets/asset-url.utils';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable, NotFoundException } from '@nestjs/common';
import {
  ContentType,
  Prisma,
  Course as PrismaCourse,
  PublishStatus,
} from '@prisma/client';
import { ERROR_MESSAGES, INCLUDE_OPTIONS } from '../constants/course.constants';
import { CourseQueryDto } from '../dto';
import {
  CourseFormatterOptions,
  buildCourseWhereConditions,
  formatCourseForPresentation,
} from '../utils/course.utils';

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
    super('CourseQueryService');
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
   * Find course by slug
   * @param slug - Course slug
   * @param includeRelations - Whether to include related data
   * @returns Course object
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
      where: { slug, deletedAt: null, status: PublishStatus.PUBLISHED },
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
            displayOrder: 'asc',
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
                displayOrder: 'asc',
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
        ERROR_MESSAGES.COURSE_SLUG_NOT_FOUND.replace('%s', slug),
      );
    }

    // Return basic course data if relations are not requested
    if (!includeRelations) {
      return course;
    }

    // Process the course data with relations and normalize lesson durations
    const chapters = (course.chapters || []).map((chapter) => ({
      ...chapter,
      lessons: (chapter.lessons || []).map((lesson) => ({
        ...lesson,
        durationSeconds: lesson.durationSeconds || 0, // Convert null to 0
      })),
    }));

    const allLessons = chapters.flatMap((chapter) => chapter.lessons || []);

    // Calculate course statistics from the lesson data
    const chapterCount = chapters.length;
    const totalLessonCount = allLessons.length;
    const videoLessonCount = allLessons.filter(
      (lesson) => lesson.contentType === ContentType.VIDEO,
    ).length;
    const documentLessonCount = allLessons.filter(
      (lesson) => lesson.contentType === ContentType.DOCUMENT,
    ).length;
    const totalDurationSeconds = allLessons.reduce(
      (acc, lesson) => acc + lesson.durationSeconds,
      0,
    );

    // Process thumbnail URL
    let thumbnailUrl: string | undefined;
    if (course.thumbnail) {
      thumbnailUrl = getThumbnailUrl(course.thumbnail, this.configService);
    }

    const transformedCourse: TransformedCourse = {
      ...course,
      chapters,
      chapterCount,
      totalLessonCount,
      videoLessonCount,
      documentLessonCount,
      totalDurationSeconds,
      thumbnailUrl,
      thumbnail: undefined,
    };

    return transformedCourse;
  }
}
