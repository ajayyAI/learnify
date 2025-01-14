import { Injectable } from "@nestjs/common";
import { CourseLevel, CourseStatus, Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { UpdateCourseDto } from "../dto/update-course.dto";
import { CourseValidationService } from "./course-validation.service";
import { SlugService } from "./slug.service";

@Injectable()
export class CourseUpdateService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: CourseValidationService,
    private readonly slugService: SlugService,
  ) {}

  async buildUpdateData(
    dto: UpdateCourseDto,
    currentCourse: any,
  ): Promise<Prisma.CourseUncheckedUpdateInput> {
    // Start with an empty update object
    const updateData: Partial<Prisma.CourseUncheckedUpdateInput> = {};

    // Handle title and slug update
    if ("title" in dto && dto.title !== currentCourse.title) {
      updateData.title = dto.title;
      if (dto.title) {
        updateData.slug = await this.slugService.ensureUniqueSlug(dto.title);
      }
    }

    // Only include fields that are explicitly set in the DTO (including null)
    if ("description" in dto) updateData.description = dto.description;
    if ("categoryId" in dto) updateData.categoryId = dto.categoryId;
    if ("level" in dto) updateData.level = dto.level as CourseLevel;
    if ("price" in dto) updateData.price = dto.price;
    if ("discountedPrice" in dto) updateData.discountedPrice = dto.discountedPrice;
    if ("whatYouLearn" in dto) updateData.whatYouLearn = dto.whatYouLearn;
    if ("requirements" in dto) updateData.requirements = dto.requirements;
    if ("language" in dto) updateData.language = dto.language;
    if ("estimatedDuration" in dto) updateData.estimatedDuration = dto.estimatedDuration;
    if ("thumbnailAssetId" in dto) updateData.thumbnailAssetId = dto.thumbnailAssetId;
    if ("previewVideoAssetId" in dto) updateData.previewVideoAssetId = dto.previewVideoAssetId;

    // Validate the update data based on course status
    if (currentCourse.status === CourseStatus.DRAFT) {
      await this.validationService.validateForDraft({ ...currentCourse, ...updateData });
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
      include: {
        category: true,
        instructor: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
        modules: {
          where: { deletedAt: null },
          include: {
            chapters: {
              where: { deletedAt: null },
            },
          },
        },
      },
    });
  }
}
