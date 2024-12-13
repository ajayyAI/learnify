import { BadRequestException, Injectable } from "@nestjs/common";
import { CourseLevel, Prisma } from "@prisma/client";
import slugify from "slugify";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { UpdateCourseDto } from "../dto/update-course.dto";

@Injectable()
export class CourseUpdateService {
  constructor(private readonly prisma: PrismaService) {}

  async validateAndGetSlug(
    title: string | undefined,
    instructorId: string,
    courseId: string,
  ) {
    if (!title) return undefined;

    const slug = slugify(title, { lower: true });
    const existingCourse = await this.prisma.course.findUnique({
      where: {
        instructorId_slug: {
          instructorId,
          slug,
        },
      },
    });

    if (existingCourse && existingCourse.id !== courseId) {
      throw new BadRequestException("Course with this title already exists");
    }

    return slug;
  }

  buildUpdateData(
    dto: UpdateCourseDto,
    slug?: string,
  ): Prisma.CourseUncheckedUpdateInput {
    // Start with an empty update object
    const updateData: Partial<Prisma.CourseUncheckedUpdateInput> = {};

    // Only include fields that are explicitly set in the DTO (including null)
    if ("title" in dto) updateData.title = dto.title;
    if ("description" in dto) updateData.description = dto.description;
    if ("categoryId" in dto) updateData.categoryId = dto.categoryId;
    if ("level" in dto) updateData.level = dto.level as CourseLevel;
    if ("price" in dto) updateData.price = dto.price;
    if ("discountedPrice" in dto)
      updateData.discountedPrice = dto.discountedPrice;
    if ("whatYouLearn" in dto) updateData.whatYouLearn = dto.whatYouLearn;
    if ("requirements" in dto) updateData.requirements = dto.requirements;
    if ("language" in dto) updateData.language = dto.language;
    if ("estimatedDuration" in dto)
      updateData.estimatedDuration = dto.estimatedDuration;
    if ("thumbnailAssetId" in dto)
      updateData.thumbnailAssetId = dto.thumbnailAssetId;
    if ("previewVideoAssetId" in dto)
      updateData.previewVideoAssetId = dto.previewVideoAssetId;

    // Add slug if provided
    if (slug) {
      updateData.slug = slug;
    }

    return updateData as Prisma.CourseUncheckedUpdateInput;
  }

  async updateCourse(
    id: string,
    updateData: Prisma.CourseUncheckedUpdateInput,
  ) {
    return await this.prisma.course.update({
      where: { id },
      data: updateData,
    });
  }
}
