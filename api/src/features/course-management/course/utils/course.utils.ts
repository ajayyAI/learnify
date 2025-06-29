import { AppConfigService } from '@/core/config/config.service';
import { getThumbnailUrl } from '@/infrastructure/assets/asset-url.utils';
import { Logger } from '@nestjs/common';
import { Asset, Course, Prisma } from '@prisma/client';
import { LOG_MESSAGES } from '../constants/course.constants';
import { CourseSearchParams } from '../interfaces/course.interfaces';

const logger = new Logger();

/**
 * Builds Prisma where conditions for course queries
 * @param params - Search parameters
 * @returns Prisma where input object
 */
export function buildCourseWhereConditions(
  params: CourseSearchParams,
): Prisma.CourseWhereInput {
  logger.debug(LOG_MESSAGES.BUILDING_WHERE_CONDITIONS);
  const { categoryId, creatorId, level, status, searchTerm } = params;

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
  }

  if (searchTerm) {
    where.OR = [
      { title: { contains: searchTerm, mode: 'insensitive' } },
      { subtitle: { contains: searchTerm, mode: 'insensitive' } },
      { description: { contains: searchTerm, mode: 'insensitive' } },
    ];
  }

  return where;
}

/**
 * Interface for course formatter options
 */
export interface CourseFormatterOptions {
  readonly configService: AppConfigService;
}

/**
 * Formats a course for presentation, removing sensitive fields and processing assets
 * @param course - Course object from database with potential includes
 * @param options - Formatter options containing services needed for URL generation
 * @returns Formatted course object with processed data
 */
export function formatCourseForPresentation<
  T extends Course & {
    _count?: unknown;
    thumbnail?: Partial<Asset> | null;
    promoVideo?: Partial<Asset> | null;
  },
>(course: T, options: CourseFormatterOptions): Omit<T, '_count'> {
  // Remove any sensitive internal fields
  const {
    _count,
    thumbnailId,
    promoVideoId,
    categoryId,
    creatorId,
    ...formattedCourse
  } = course;

  // Transform the thumbnail to a URL if present
  if (formattedCourse.thumbnail) {
    const thumbnailUrl = getThumbnailUrl(
      formattedCourse.thumbnail,
      options.configService,
    );

    // Replace the thumbnail asset with just the URL
    (formattedCourse as unknown as { thumbnailUrl: string }).thumbnailUrl =
      thumbnailUrl;
    (formattedCourse as unknown as { thumbnail: Asset | null }).thumbnail =
      undefined;
  }

  return formattedCourse as Omit<T, '_count'>;
}
