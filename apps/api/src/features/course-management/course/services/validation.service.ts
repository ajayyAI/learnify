import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable } from "@nestjs/common";
import { Course } from "@prisma/client";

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

  async validateForPublish(course: Course): Promise<ValidationResult> {
    const errors: string[] = [];

    if (!course.title?.trim()) errors.push("Course must have a title");
    if (!course.description?.trim())
      errors.push("Course must have a description");
    if (!course.thumbnailId) errors.push("Course must have a thumbnail image");

    if (course.learningObjectives.length === 0) {
      errors.push("Course must have at least one learning objective");
    }

    const chapters = await this.prisma.courseChapter.findMany({
      where: { courseId: course.id },
      include: {
        lessons: true,
      },
    });

    if (chapters.length === 0) {
      errors.push("Course must have at least one chapter");
    } else {
      const hasLessons = chapters.some((chapter) => chapter.lessons.length > 0);
      if (!hasLessons) {
        errors.push("Course must have at least one lesson");
      }
    }

    if (course.price && course.price.toNumber() > 0) {
      if (!course.categoryId) {
        errors.push("Paid courses must have a category");
      }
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
}
