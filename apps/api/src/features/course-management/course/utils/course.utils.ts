import { AppConfigService } from "@/core/config/config.service";
import {
  getPromoVideoUrls,
  getThumbnailUrl,
} from "@/infrastructure/assets/asset-url.utils";
import { Logger } from "@nestjs/common";
import { Asset, Course, Prisma, PublishStatus } from "@prisma/client";
import slugify from "slugify";
import { LOG_MESSAGES } from "../constants/course.constants";
import { UpdateCourseDto } from "../dto";
import { CourseSearchParams } from "../interfaces/course.interfaces";

const logger = new Logger();

/**
 * Creates a slug from a course title
 * @param title - Course title
 * @returns Slugified string
 */
export function createCourseSlug(title: string): string {
  logger.debug(LOG_MESSAGES.GENERATING_SLUG.replace("%s", title));
  return slugify(title.trim(), { lower: true, strict: true });
}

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
  } else {
    // Default to published courses unless explicitly specified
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

/**
 * Creates a course update input object from update DTO
 * @param data - Update course DTO data
 * @returns Prisma update input object
 */
export function createCourseUpdateData(
  data: UpdateCourseDto,
): Prisma.CourseUpdateInput {
  const updateData: Prisma.CourseUpdateInput = {};

  if (data.categoryId) {
    updateData.category = { connect: { id: data.categoryId } };
  }

  if (data.title !== undefined) {
    updateData.title = data.title.trim();
  }

  if (data.subtitle !== undefined) {
    updateData.subtitle = data.subtitle.trim();
  }

  if (data.description !== undefined) {
    updateData.description = data.description.trim();
  }

  if (data.thumbnailId) {
    updateData.thumbnail = { connect: { id: data.thumbnailId } };
  }

  if (data.promoVideoId) {
    updateData.promoVideo = { connect: { id: data.promoVideoId } };
  }

  if (data.level) {
    updateData.level = data.level;
  }

  if (data.learningObjectives) {
    updateData.learningObjectives = data.learningObjectives;
  }

  if (data.prerequisites) {
    updateData.prerequisites = data.prerequisites;
  }

  if (data.language) {
    updateData.language = data.language;
  }

  if (data.price) {
    updateData.price = new Prisma.Decimal(data.price);
  }

  if (data.salePrice) {
    updateData.salePrice = new Prisma.Decimal(data.salePrice);
  }

  if (data.salePriceEndDate) {
    updateData.salePriceEndDate = data.salePriceEndDate;
  }

  updateData.updatedAt = new Date();

  return updateData;
}

/**
 * Checks if a course update includes content-related fields
 * @param data - Update course DTO data
 * @returns True if content-related fields are being updated
 */
export function hasContentUpdates(data: UpdateCourseDto): boolean {
  return !!(
    data.title ||
    data.subtitle ||
    data.description ||
    data.thumbnailId ||
    data.promoVideoId ||
    data.learningObjectives ||
    data.prerequisites
  );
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
>(course: T, options: CourseFormatterOptions): Omit<T, "_count"> {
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

  // Transform the promo video to URLs if present
  if (formattedCourse.promoVideo) {
    const { playbackUrl, thumbnailUrl } = getPromoVideoUrls(
      formattedCourse.promoVideo,
      options.configService,
    );

    // Replace the promo video asset with just the URLs
    (
      formattedCourse as unknown as {
        promoVideoUrl: string;
        promoVideoThumbnailUrl: string;
      }
    ).promoVideoUrl = playbackUrl;

    (
      formattedCourse as unknown as {
        promoVideoThumbnailUrl: string;
      }
    ).promoVideoThumbnailUrl = thumbnailUrl;

    // Remove the original asset object
    (formattedCourse as unknown as { promoVideo: Asset | null }).promoVideo =
      undefined;
  }

  return formattedCourse as Omit<T, "_count">;
}
