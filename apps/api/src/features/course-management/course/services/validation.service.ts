import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable } from "@nestjs/common";
import { Course } from "@prisma/client";
import { UpdateCourseDto } from "../dto";

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

interface DependencyCount {
  activeEnrollments?: number;
  pendingPayments?: number;
}

@Injectable()
export class CourseValidationService {
  constructor(private prisma: PrismaService) {}

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  async validateForPublish(course: Course): Promise<ValidationResult> {
    const errors: string[] = [];

    // === ESSENTIAL INFORMATION VALIDATION ===
    if (!course.title?.trim()) {
      errors.push("Course must have a title");
    } else if (course.title.trim().length < 5) {
      errors.push("Course title must be at least 5 characters long");
    } else if (course.title.trim().length > 100) {
      errors.push("Course title cannot exceed 100 characters");
    }

    if (!course.subtitle?.trim()) {
      errors.push("Course must have a subtitle");
    } else if (course.subtitle.trim().length < 10) {
      errors.push("Course subtitle must be at least 10 characters long");
    } else if (course.subtitle.trim().length > 200) {
      errors.push("Course subtitle cannot exceed 200 characters");
    }

    if (!course.description?.trim()) {
      errors.push("Course must have a description");
    } else if (course.description.trim().length < 50) {
      errors.push(
        "Course description must be at least 50 characters long to adequately describe course content",
      );
    }

    // === CATEGORY VALIDATION ===
    if (course.categoryId) {
      const categoryExists = await this.prisma.category.findUnique({
        where: { id: course.categoryId },
      });
      if (!categoryExists) {
        errors.push(`Category with ID '${course.categoryId}' does not exist`);
      }
    } else {
      errors.push("Course must have a category");
    }

    // === MEDIA ASSETS VALIDATION ===
    if (course.thumbnailId) {
      const thumbnail = await this.prisma.asset.findUnique({
        where: { id: course.thumbnailId },
      });
      if (!thumbnail) {
        errors.push("Course thumbnail asset does not exist");
      } else if (thumbnail.status !== "READY") {
        errors.push(
          "Course thumbnail is not ready for use (still processing or failed)",
        );
      }
    } else {
      errors.push("Course must have a thumbnail image");
    }

    if (course.promoVideoId) {
      const promoVideo = await this.prisma.asset.findUnique({
        where: { id: course.promoVideoId },
      });
      if (!promoVideo) {
        errors.push("Course promo video asset does not exist");
      } else if (promoVideo.status !== "READY") {
        errors.push(
          "Course promo video is not ready for use (still processing or failed)",
        );
      }
    }

    // === COURSE METADATA VALIDATION ===
    if (!course.level) {
      errors.push("Course must have a difficulty level specified");
    }

    if (!course.language || course.language.trim().length === 0) {
      errors.push("Course must have a language specified");
    }

    if (!course.learningObjectives || course.learningObjectives.length === 0) {
      errors.push("Course must have at least one learning objective");
    } else {
      for (let i = 0; i < course.learningObjectives.length; i++) {
        const objective = course.learningObjectives[i];
        if (!objective || objective.trim().length < 10) {
          errors.push(
            `Learning objective #${i + 1} must be at least 10 characters long`,
          );
        }
      }

      if (course.learningObjectives.length < 3) {
        errors.push(
          "Course should have at least 3 learning objectives for a comprehensive learning experience",
        );
      }
    }

    // === PRICING VALIDATION ===
    if (course.price && course.price.toNumber() > 0) {
      // Additional validations for paid courses
      if (course.price.toNumber() < 1) {
        errors.push("Paid courses must have a price of at least $1.00");
      }

      // Validate sale price if present
      if (course.salePrice) {
        if (course.salePrice.toNumber() <= 0) {
          errors.push("Sale price must be greater than zero");
        }
        if (course.salePrice.toNumber() >= course.price.toNumber()) {
          errors.push("Sale price must be less than the regular price");
        }

        // Validate sale end date if present
        if (course.salePriceEndDate) {
          const now = new Date();
          if (course.salePriceEndDate <= now) {
            errors.push("Sale price end date must be in the future");
          }
        } else {
          errors.push(
            "Courses with sale prices must have a sale end date specified",
          );
        }
      }
    }

    // === COURSE CONTENT VALIDATION ===
    const chapters = await this.prisma.courseChapter.findMany({
      where: { courseId: course.id },
      include: {
        lessons: {
          include: {
            mediaAsset: true,
          },
        },
      },
      orderBy: { displayOrder: "asc" },
    });

    if (chapters.length === 0) {
      errors.push("Course must have at least one chapter");
    } else if (chapters.length < 2) {
      errors.push(
        "Course should have at least 2 chapters for a well-structured learning experience",
      );
    }

    // Validate chapter structure and ordering
    let previousOrder = -1;
    for (let i = 0; i < chapters.length; i++) {
      const chapter = chapters[i];

      if (!chapter.title || chapter.title.trim().length === 0) {
        errors.push(`Chapter #${i + 1} must have a title`);
      }

      if (chapter.displayOrder <= previousOrder) {
        errors.push(
          `Chapter display order issue detected: Chapter #${i + 1} has an invalid display order value`,
        );
      }
      previousOrder = chapter.displayOrder;

      // Check for lessons
      if (chapter.lessons.length === 0) {
        errors.push(
          `Chapter "${chapter.title}" (${chapter.id}) must have at least one lesson`,
        );
      }

      // Validate lessons within each chapter
      let lessonPreviousOrder = -1;
      for (let j = 0; j < chapter.lessons.length; j++) {
        const lesson = chapter.lessons[j];

        if (!lesson.title || lesson.title.trim().length === 0) {
          errors.push(
            `Lesson #${j + 1} in Chapter "${chapter.title}" must have a title`,
          );
        }

        if (lesson.displayOrder <= lessonPreviousOrder) {
          errors.push(
            `Lesson display order issue detected in Chapter "${chapter.title}": Lesson #${j + 1} has an invalid display order`,
          );
        }
        lessonPreviousOrder = lesson.displayOrder;

        if (lesson.contentType === "VIDEO" && !lesson.mediaAssetId) {
          errors.push(
            `Video lesson "${lesson.title}" must have a media asset attached`,
          );
        } else if (lesson.contentType === "VIDEO" && lesson.mediaAssetId) {
          if (!lesson.mediaAsset) {
            errors.push(
              `Media asset for lesson "${lesson.title}" does not exist`,
            );
          } else if (lesson.mediaAsset.status !== "READY") {
            errors.push(
              `Media asset for lesson "${lesson.title}" is not ready (still processing or failed)`,
            );
          }
        }

        if (lesson.contentType === "QUIZ" && !lesson.quizId) {
          errors.push(
            `Quiz lesson "${lesson.title}" must have a quiz attached`,
          );
        }

        if (lesson.contentType === "ASSIGNMENT" && !lesson.assignmentId) {
          errors.push(
            `Assignment lesson "${lesson.title}" must have an assignment attached`,
          );
        }

        if (!lesson.durationSeconds || lesson.durationSeconds <= 0) {
          errors.push(
            `Lesson "${lesson.title}" must have a valid duration specified`,
          );
        }
      }
    }

    // === COURSE INSTRUCTOR VALIDATION ===
    const instructors = await this.prisma.courseInstructor.findMany({
      where: { courseId: course.id },
      include: { instructor: true },
    });

    if (instructors.length === 0) {
      errors.push("Course must have at least one instructor assigned");
    } else {
      for (const instructorEntry of instructors) {
        const instructor = instructorEntry.instructor;
        if (!instructor.headline || instructor.headline.trim().length === 0) {
          errors.push(
            `Instructor ${instructor.name} must have a headline specified`,
          );
        }
        if (!instructor.bio || instructor.bio.trim().length === 0) {
          errors.push(
            `Instructor ${instructor.name} must have a bio specified`,
          );
        }
      }
    }

    // === TOTAL COURSE CONTENT QUANTITY VALIDATION ===
    let totalLessonCount = 0;
    let totalDurationSeconds = 0;

    for (const chapter of chapters) {
      totalLessonCount += chapter.lessons.length;
      for (const lesson of chapter.lessons) {
        if (lesson.durationSeconds) {
          totalDurationSeconds += lesson.durationSeconds;
        }
      }
    }

    // Minimum content requirements
    if (totalLessonCount < 5) {
      errors.push(
        `Course has only ${totalLessonCount} lessons. A quality course should have at least 5 lessons`,
      );
    }

    // Check minimum course duration (30 minutes)
    if (totalDurationSeconds < 1800) {
      const minutes = Math.floor(totalDurationSeconds / 60);
      errors.push(
        `Course duration is only ${minutes} minutes. A quality course should be at least 30 minutes long`,
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  async validateForUnpublish(courseId: string): Promise<ValidationResult> {
    const dependencyCounts = await this.getCourseDependencyCounts(courseId);
    const errors: string[] = [];

    if (dependencyCounts.activeEnrollments > 0) {
      errors.push(
        `Cannot unpublish a course with ${dependencyCounts.activeEnrollments} active enrollments`,
      );
    }

    if (dependencyCounts.pendingPayments > 0) {
      errors.push(
        `Cannot unpublish a course with ${dependencyCounts.pendingPayments} pending payments`,
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  async validateForArchive(courseId: string): Promise<ValidationResult> {
    const dependencyCounts = await this.getCourseDependencyCounts(courseId);
    const errors: string[] = [];

    if (dependencyCounts.activeEnrollments > 0) {
      errors.push(
        `Cannot archive a course with ${dependencyCounts.activeEnrollments} active enrollments`,
      );
    }

    if (dependencyCounts.pendingPayments > 0) {
      errors.push(
        `Cannot archive a course with ${dependencyCounts.pendingPayments} pending payments`,
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  async calculateCourseMetrics(courseId: string): Promise<{
    totalDurationSeconds: number;
    totalLessonCount: number;
  }> {
    const chapters = await this.prisma.courseChapter.findMany({
      where: { courseId },
      include: {
        lessons: true,
      },
    });

    let totalDurationSeconds = 0;
    let totalLessonCount = 0;

    for (const chapter of chapters) {
      totalLessonCount += chapter.lessons.length;
      for (const lesson of chapter.lessons) {
        if (lesson.durationSeconds) {
          totalDurationSeconds += lesson.durationSeconds;
        }
      }
    }

    return {
      totalDurationSeconds,
      totalLessonCount,
    };
  }

  private async getCourseDependencyCounts(
    courseId: string,
  ): Promise<DependencyCount> {
    const [activeEnrollments, pendingPayments] = await Promise.all([
      this.prisma.enrollment.count({
        where: {
          courseId,
          status: "ACTIVE",
        },
      }),
      this.prisma.payment.count({
        where: {
          courseId,
          status: "PENDING",
        },
      }),
    ]);

    return {
      activeEnrollments,
      pendingPayments,
    };
  }

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  async validateForUpdate(
    courseId: string,
    updateData: UpdateCourseDto,
  ): Promise<ValidationResult> {
    const errors: string[] = [];
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      errors.push(`Course with ID '${courseId}' not found`);
      return { isValid: false, errors };
    }

    if (updateData.title !== undefined) {
      if (!updateData.title.trim()) {
        errors.push("Course title cannot be empty");
      } else if (updateData.title.trim().length > 100) {
        errors.push("Course title cannot exceed 100 characters");
      }
    }

    if (
      updateData.subtitle !== undefined &&
      updateData.subtitle.trim().length > 200
    ) {
      errors.push("Course subtitle cannot exceed 200 characters");
    }

    if (updateData.categoryId) {
      const categoryExists = await this.prisma.category.findUnique({
        where: { id: updateData.categoryId },
      });

      if (!categoryExists) {
        errors.push(`Category with ID '${updateData.categoryId}' not found`);
      }
    }

    if (updateData.price !== undefined) {
      const price = Number.parseFloat(updateData.price);
      if (Number.isNaN(price) || price < 0) {
        errors.push("Price must be a non-negative number");
      }
    }

    if (updateData.salePrice !== undefined) {
      const salePrice = Number.parseFloat(updateData.salePrice);
      const regularPrice =
        updateData.price !== undefined
          ? Number.parseFloat(updateData.price)
          : course.price.toNumber();

      if (Number.isNaN(salePrice) || salePrice < 0) {
        errors.push("Sale price must be a non-negative number");
      } else if (salePrice >= regularPrice) {
        errors.push("Sale price must be less than the regular price");
      }
    }

    if (updateData.salePriceEndDate) {
      const endDate = new Date(updateData.salePriceEndDate);
      if (Number.isNaN(endDate.getTime())) {
        errors.push("Invalid sale price end date");
      } else if (endDate < new Date()) {
        errors.push("Sale price end date cannot be in the past");
      }
    }

    if (updateData.thumbnailId) {
      const thumbnailExists = await this.prisma.asset.findUnique({
        where: { id: updateData.thumbnailId },
      });
      if (!thumbnailExists) {
        errors.push(
          `Thumbnail asset with ID '${updateData.thumbnailId}' not found`,
        );
      }
    }

    if (updateData.promoVideoId) {
      const promoVideoExists = await this.prisma.asset.findUnique({
        where: { id: updateData.promoVideoId },
      });
      if (!promoVideoExists) {
        errors.push(
          `Promo video asset with ID '${updateData.promoVideoId}' not found`,
        );
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}
