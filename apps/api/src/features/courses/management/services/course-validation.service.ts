import { BadRequestException, Injectable } from "@nestjs/common";
import { AssetStatus, ContentState, UserRole } from "@prisma/client";
import { MediaService } from "src/features/media/media.service";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import {
  COURSE_VALIDATION_RULES,
  CourseIncludes,
  ValidationResult,
} from "../types/course.types";

@Injectable()
export class CourseValidationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mediaService: MediaService,
  ) {}

  async validateAsset(assetId: string): Promise<void> {
    const asset = await this.mediaService.findAssetWithId(assetId);
    if (!asset) {
      throw new BadRequestException(`Asset with ID ${assetId} not found`);
    }

    if (asset.status !== AssetStatus.READY) {
      throw new BadRequestException(
        `Asset ${assetId} must be processed before using`,
      );
    }
  }

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: ignore
  async validateForPublish(courseId: string): Promise<ValidationResult> {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        ...CourseIncludes,
        instructors: {
          include: {
            instructor: {
              select: {
                id: true,
                role: true,
                isActive: true,
              },
            },
          },
        },
      },
    });

    if (!course) {
      throw new BadRequestException(`Course with ID ${courseId} not found`);
    }

    const errors: string[] = [];
    let totalDuration = 0;
    let totalLectures = 0;

    // Validate instructors
    if (
      !course.instructors ||
      course.instructors.length < COURSE_VALIDATION_RULES.MIN_INSTRUCTORS
    ) {
      errors.push(
        `At least ${COURSE_VALIDATION_RULES.MIN_INSTRUCTORS} instructor is required`,
      );
    } else {
      // Check instructor roles and status
      const invalidInstructors = course.instructors.filter(
        (i) =>
          i.instructor.role !== UserRole.INSTRUCTOR || !i.instructor.isActive,
      );

      if (invalidInstructors.length > 0) {
        errors.push("All instructors must have active INSTRUCTOR role");
      }

      // Validate instructor details
      course.instructors.forEach((instructor) => {
        if (
          !instructor.bio ||
          instructor.bio.length <
            COURSE_VALIDATION_RULES.MIN_INSTRUCTOR_BIO_LENGTH
        ) {
          errors.push(
            `Instructor ${instructor.instructor.id} must have a bio of at least ${COURSE_VALIDATION_RULES.MIN_INSTRUCTOR_BIO_LENGTH} characters`,
          );
        }
        if (
          !instructor.title ||
          instructor.title.length <
            COURSE_VALIDATION_RULES.MIN_INSTRUCTOR_TITLE_LENGTH
        ) {
          errors.push(
            `Instructor ${instructor.instructor.id} must have a title of at least ${COURSE_VALIDATION_RULES.MIN_INSTRUCTOR_TITLE_LENGTH} characters`,
          );
        }
      });

      // Ensure at least one featured instructor
      const hasFeaturedInstructor = course.instructors.some((i) => i.featured);
      if (!hasFeaturedInstructor) {
        errors.push("At least one instructor must be marked as featured");
      }
    }

    // Validate sections and contents
    if (
      !course.sections ||
      course.sections.length < COURSE_VALIDATION_RULES.MIN_SECTIONS
    ) {
      errors.push(
        `Course must have at least ${COURSE_VALIDATION_RULES.MIN_SECTIONS} sections`,
      );
    } else {
      course.sections.forEach((section, sectionIndex) => {
        const contents = section.contents || [];

        if (
          contents.length < COURSE_VALIDATION_RULES.MIN_CONTENTS_PER_SECTION
        ) {
          errors.push(
            `Section ${sectionIndex + 1} must have at least ${COURSE_VALIDATION_RULES.MIN_CONTENTS_PER_SECTION} content items`,
          );
        }

        contents.forEach((content) => {
          if (content.duration) {
            totalDuration += content.duration;
          }
          totalLectures++;
        });
      });
    }

    // Validate total content count
    if (totalLectures < COURSE_VALIDATION_RULES.MIN_TOTAL_CONTENTS) {
      errors.push(
        `Course must have at least ${COURSE_VALIDATION_RULES.MIN_TOTAL_CONTENTS} content items in total`,
      );
    }

    // Validate total duration
    if (totalDuration < COURSE_VALIDATION_RULES.MIN_TOTAL_DURATION) {
      const minutes = Math.ceil(
        COURSE_VALIDATION_RULES.MIN_TOTAL_DURATION / 60,
      );
      errors.push(`Course must have at least ${minutes} minutes of content`);
    }

    // Validate preview content
    const previewContents = course.sections
      .flatMap((s) => s.contents)
      .filter((c) => c.isPreview);

    if (
      previewContents.length > COURSE_VALIDATION_RULES.PREVIEW_CONTENT_LIMIT
    ) {
      errors.push(
        `Course can have at most ${COURSE_VALIDATION_RULES.PREVIEW_CONTENT_LIMIT} preview contents`,
      );
    }

    const previewDuration = previewContents.reduce(
      (total, content) => total + (content.duration || 0),
      0,
    );
    if (previewDuration > COURSE_VALIDATION_RULES.PREVIEW_DURATION_LIMIT) {
      const minutes = Math.ceil(
        COURSE_VALIDATION_RULES.PREVIEW_DURATION_LIMIT / 60,
      );
      errors.push(
        `Total preview content duration cannot exceed ${minutes} minutes`,
      );
    }

    // Validate required fields
    const requiredFields = [
      { field: "title", label: "Title" },
      { field: "subtitle", label: "Subtitle" },
      { field: "description", label: "Description" },
      { field: "categoryId", label: "Category" },
      { field: "level", label: "Level" },
      { field: "price", label: "Price" },
      { field: "thumbnailId", label: "Thumbnail" },
    ] as const;

    requiredFields.forEach(({ field, label }) => {
      if (!course[field]) {
        errors.push(`${label} is required`);
      }
    });

    // Validate arrays
    if (
      !course.learningGoals ||
      course.learningGoals.length < COURSE_VALIDATION_RULES.MIN_LEARNING_GOALS
    ) {
      errors.push(
        `At least ${COURSE_VALIDATION_RULES.MIN_LEARNING_GOALS} learning goals are required`,
      );
    }

    if (
      !course.requirements ||
      course.requirements.length < COURSE_VALIDATION_RULES.MIN_REQUIREMENTS
    ) {
      errors.push(
        `At least ${COURSE_VALIDATION_RULES.MIN_REQUIREMENTS} requirements are required`,
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
      metadata: {
        totalDuration,
        totalLectures,
      },
    };
  }

  async validateForUnpublish(courseId: string): Promise<ValidationResult> {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        enrollments: {
          where: {
            isActive: true,
          },
        },
      },
    });

    if (!course) {
      throw new BadRequestException(`Course with ID ${courseId} not found`);
    }

    if (course.status !== ContentState.PUBLISHED) {
      throw new BadRequestException(
        "Cannot unpublish a course that is not published",
      );
    }

    const errors: string[] = [];

    if (course.enrollments.length > 0) {
      errors.push("Cannot unpublish a course with active enrollments");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}
