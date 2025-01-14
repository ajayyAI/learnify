import { BadRequestException, Injectable } from "@nestjs/common";
import { ChapterStatus, Prisma, UserRole } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { TUser } from "src/shared/types/user.types";
import { CourseWithModules } from "../types/course.types";

@Injectable()
export class CourseValidationService {
  constructor(private readonly prisma: PrismaService) {}

  async validateCourseExists(id: string, user: TUser) {
    const course = await this.prisma.course.findUnique({
      where: { id, deletedAt: null },
    });

    if (!course) {
      throw new BadRequestException("Course not found");
    }

    const isAuthorized =
      course.instructorId === user.id || user.role === UserRole.ADMIN;

    if (!isAuthorized) {
      throw new BadRequestException(
        "You are not authorized to access or modify this course",
      );
    }

    return course;
  }

  async validateCategory(categoryId?: number) {
    if (!categoryId) return;

    // Additional strict validation
    if (!Number.isInteger(categoryId)) {
      throw new BadRequestException("Category ID must be an integer");
    }

    if (categoryId < 1 || categoryId > 2147483647) {
      throw new BadRequestException("Category ID is out of valid range");
    }

    const category = await this.prisma.courseCategory.findUnique({
      where: { id: categoryId },
    });

    if (!category) {
      throw new BadRequestException("Invalid category ID");
    }
  }

  async validateAssets(
    thumbnailAssetId?: string,
    previewVideoAssetId?: string,
  ) {
    const assetIds = [thumbnailAssetId, previewVideoAssetId].filter(Boolean);
    if (assetIds.length === 0) return;

    const assets = await this.prisma.asset.findMany({
      where: {
        id: { in: assetIds },
        deletedAt: null,
      },
    });

    const foundAssetIds = new Set(assets.map((a) => a.id));

    if (thumbnailAssetId && !foundAssetIds.has(thumbnailAssetId)) {
      throw new BadRequestException("Thumbnail asset not found or deleted");
    }

    if (previewVideoAssetId && !foundAssetIds.has(previewVideoAssetId)) {
      throw new BadRequestException("Preview video asset not found or deleted");
    }
  }

  validatePricing(newPrice: number | null, newDiscountedPrice: number | null) {
    if (newDiscountedPrice === null || newPrice === null) return;

    if (newDiscountedPrice >= newPrice) {
      throw new BadRequestException(
        "Discounted price must be less than the regular price",
      );
    }

    const discountPercentage =
      ((newPrice - newDiscountedPrice) / newPrice) * 100;

    if (discountPercentage < 5) {
      throw new BadRequestException(
        "Discount must be at least 5% of the regular price",
      );
    }
  }

  validatePrice(course: CourseWithModules, errors: string[]) {
    const price = this.convertToNumber(course.price);

    if (!this.isValidPrice(price)) {
      errors.push("Valid course price is required");
      return;
    }

    if (course.discountedPrice !== null) {
      const discountPrice = this.convertToNumber(course.discountedPrice);

      if (!this.isValidPrice(discountPrice)) {
        errors.push("Discount price must be a valid number");
        return;
      }

      if (discountPrice !== null && price !== null && discountPrice >= price) {
        errors.push("Discount price must be less than the course price");
      }
    }
  }

  validateMedia(course: CourseWithModules, errors: string[]) {
    if (!course.thumbnailAssetId) {
      errors.push("Course thumbnail is required");
    }

    if (!course.previewVideoAssetId) {
      errors.push("Course preview video is required");
    }
  }

  validateModules(course: CourseWithModules, errors: string[]) {
    if (course.modules?.length === 0) {
      errors.push("At least one module is required");
      return;
    }

    let hasPublishedChapter = false;
    for (const module of course.modules) {
      if (
        module.chapters?.some(
          (chapter) => chapter.status === ChapterStatus.PUBLISHED,
        )
      ) {
        hasPublishedChapter = true;
        break;
      }
    }

    if (!hasPublishedChapter) {
      errors.push("At least one published chapter is required");
    }
  }

  async validateForPublish(course: CourseWithModules) {
    const errors: string[] = [];

    // Validate required fields
    if (!course.title) {
      errors.push("Course title is required");
    }
    if (!course.description) {
      errors.push("Course description is required");
    }
    if (!course.categoryId) {
      errors.push("Course category is required");
    }

    // Validate content requirements
    if (!course.whatYouLearn || course.whatYouLearn.length < 3) {
      errors.push("At least three learning outcomes are required");
    }
    if (!course.requirements || course.requirements.length < 1) {
      errors.push("At least one course requirement is required");
    }

    // Validate modules and chapters
    if (!course.modules || course.modules.length === 0) {
      errors.push("At least one module is required");
    } else {
      let hasPublicChapter = false;
      for (const module of course.modules) {
        if (!module.chapters || module.chapters.length === 0) {
          errors.push(`Module "${module.title}" must have at least one chapter`);
        } else {
          hasPublicChapter = hasPublicChapter || module.chapters.some(ch => ch.isPreview);
        }
      }
      if (!hasPublicChapter) {
        errors.push("At least one preview chapter is required");
      }
    }

    if (errors.length > 0) {
      throw new BadRequestException({
        message: "Course cannot be published",
        errors,
      });
    }
  }

  async validateForDraft(course: Partial<CourseWithModules>) {
    // Minimal validation for draft state
    const errors: string[] = [];

    if (course.title && course.title.length < 3) {
      errors.push("Title must be at least 3 characters long");
    }
    if (course.description && course.description.length < 20) {
      errors.push("Description must be at least 20 characters long");
    }
        
    if (course.price && course.price.toNumber() < 0) {
      errors.push("Price cannot be negative");
    }

    if (errors.length > 0) {
      throw new BadRequestException({
        message: "Invalid draft data",
        errors,
      });
    }
  }

  private convertToNumber(
    value: number | Prisma.Decimal | string | null,
  ): number | null {
    if (value === null) {
      return null;
    }

    if (value instanceof Prisma.Decimal) {
      return value.toNumber();
    }

    if (typeof value === "string") {
      return Number.parseFloat(value);
    }

    return value;
  }

  private isValidPrice(price: number | null): boolean {
    return price !== null && !Number.isNaN(price) && price >= 0;
  }

  async validateInstructor(instructorId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: instructorId },
    });
    if (!user || user.role !== UserRole.INSTRUCTOR) {
      throw new BadRequestException("Invalid instructor ID");
    }
  }
}
