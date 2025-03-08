import { Logger } from "@nestjs/common";
import { Course, Prisma, PublishStatus } from "@prisma/client";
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
 * Formats a course for presentation, removing sensitive fields
 * @param course - Course object from database with potential includes
 * @returns Formatted course object
 */
export function formatCourseForPresentation<
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  T extends Course & { _count?: any },
>(course: T): Omit<T, "_count"> {
  // Remove any sensitive internal fields
  const { _count, ...formattedCourse } = course;

  return formattedCourse as Omit<T, "_count">;
}
