import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { UpdateCourseDto } from "../dto/course.dto";
import {
  COURSE_VALIDATION_RULES,
  CourseIncludes,
  CourseWithInstructors,
} from "../types/course.types";
import { SlugService } from "./slug.service";

@Injectable()
export class CourseUpdateService {
  private readonly logger = new Logger(CourseUpdateService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly slugService: SlugService,
  ) {}

  async updateCourse(
    id: string,
    dto: UpdateCourseDto,
  ): Promise<CourseWithInstructors> {
    try {
      const currentCourse = await this.getCurrentCourse(id);
      const updateData = await this.prepareUpdateData(id, dto, currentCourse);

      if (!updateData) return currentCourse;

      return await this.prisma.course.update({
        where: { id },
        data: updateData,
        include: CourseIncludes,
      });
    } catch (error) {
      this.logger.error(`Update failed: ${error.message}`, error.stack);
      throw new BadRequestException(`Course update failed: ${error.message}`);
    }
  }

  private async getCurrentCourse(id: string): Promise<CourseWithInstructors> {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: CourseIncludes,
    });

    if (!course) {
      throw new BadRequestException("Course not found");
    }

    return course;
  }

  private async prepareUpdateData(
    courseId: string,
    dto: UpdateCourseDto,
    current: CourseWithInstructors,
  ): Promise<Prisma.CourseUpdateInput | null> {
    const updateData: Prisma.CourseUpdateInput = {};
    let hasChanges = false;

    // Title and Slug
    if (dto.title && dto.title !== current.title) {
      updateData.title = dto.title;
      updateData.slug = await this.slugService.ensureUniqueSlug(dto.title);
      hasChanges = true;
    }

    // Basic Fields
    const basicFields = [
      "subtitle",
      "description",
      "categoryId",
      "level",
      "language",
    ];
    basicFields.forEach((field) => {
      if (dto[field] !== undefined && dto[field] !== current[field]) {
        updateData[field] = dto[field];
        hasChanges = true;
      }
    });

    // Pricing
    if (dto.price !== undefined || dto.discountPrice !== undefined) {
      const price = dto.price ?? current.price;
      const discountPrice = dto.discountPrice ?? current.discountPrice;

      if (discountPrice && discountPrice >= price) {
        throw new BadRequestException(
          "Discount price must be less than regular price",
        );
      }

      updateData.price = price;
      updateData.discountPrice = discountPrice;
      hasChanges = true;
    }

    // Arrays
    if (dto.learningGoals) {
      const cleaned = [...new Set(dto.learningGoals.map((g) => g.trim()))];
      updateData.learningGoals = cleaned;
      hasChanges = true;
    }

    if (dto.requirements) {
      const cleaned = [...new Set(dto.requirements.map((r) => r.trim()))];
      updateData.requirements = cleaned;
      hasChanges = true;
    }

    // Media Assets
    if (dto.thumbnailId && !this.isValidAssetId(dto.thumbnailId)) {
      throw new BadRequestException("Invalid thumbnail ID format");
    }
    if (dto.previewVideoId && !this.isValidAssetId(dto.previewVideoId)) {
      throw new BadRequestException("Invalid preview video ID format");
    }

    ["thumbnailId", "previewVideoId"].forEach((field) => {
      if (dto[field] !== undefined && dto[field] !== current[field]) {
        updateData[field] = dto[field];
        hasChanges = true;
      }
    });

    // Instructors
    if (dto.instructors) {
      const instructorIds = dto.instructors.map((i) => i.instructorId);
      await this.validateInstructors(instructorIds);
      hasChanges = true;
    }

    return hasChanges ? updateData : null;
  }

  private isValidAssetId(id: string): boolean {
    return COURSE_VALIDATION_RULES.ASSET_ID_PATTERN.test(id);
  }

  private async validateInstructors(instructorIds: string[]) {
    const validInstructors = await this.prisma.user.count({
      where: {
        id: { in: instructorIds },
        role: UserRole.INSTRUCTOR,
      },
    });

    if (validInstructors !== instructorIds.length) {
      throw new BadRequestException("One or more invalid instructors");
    }
  }
}
