import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, NotFoundException } from "@nestjs/common";
import { LessonProgress, Prisma } from "@prisma/client";
import { LessonProgressUpdateDto } from "../dto";
import { LessonProgressUpdateResult } from "../types/lesson-progress.types";

/**
 * Repository for managing lesson progress
 */
@Injectable()
export class LessonProgressRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Update progress for a specific lesson in an enrollment
   * @param lessonId Lesson ID
   * @param enrollmentId Enrollment ID
   * @param progressData Progress update data
   * @returns The progress update result with previous and updated enrollment data
   */

  async updateProgress(
    lessonId: string,
    enrollmentId: string,
    progressData: Omit<LessonProgressUpdateDto, "enrollmentId">,
  ): Promise<LessonProgressUpdateResult> {
    const [enrollment, lesson] = await this.validateEntities(
      enrollmentId,
      lessonId,
    );
    const previousEnrollment = { ...enrollment };

    return this.prisma.$transaction(async (tx) => {
      const lessonProgress = await this.handleLessonProgress(
        tx,
        lessonId,
        enrollmentId,
        progressData,
        enrollment,
      );
      const allLessonProgress = await tx.lessonProgress.findMany({
        where: { enrollmentId },
      });
      const courseLessons = await tx.lesson.findMany({
        where: { chapterId: lesson.chapterId },
      });
      const newProgressPercentage = this.calculateProgressPercentage(
        allLessonProgress,
        courseLessons.length,
      );
      const updatedEnrollment = await this.updateEnrollment(
        tx,
        enrollmentId,
        lessonId,
        newProgressPercentage,
        enrollment,
      );

      return {
        previous: previousEnrollment,
        updated: updatedEnrollment,
        lesson,
        lessonProgress,
      };
    });
  }

  private async validateEntities(enrollmentId: string, lessonId: string) {
    const [enrollment, lesson] = await Promise.all([
      this.prisma.enrollment.findUnique({
        where: { id: enrollmentId },
        include: { lessonProgress: true },
      }),
      this.prisma.lesson.findUnique({ where: { id: lessonId } }),
    ]);

    if (!enrollment)
      throw new NotFoundException(
        `Enrollment with ID '${enrollmentId}' not found`,
      );
    if (!lesson)
      throw new NotFoundException(`Lesson with ID '${lessonId}' not found`);
    return [enrollment, lesson] as const;
  }

  private async handleLessonProgress(
    tx: Prisma.TransactionClient,
    lessonId: string,
    enrollmentId: string,
    progressData: Omit<LessonProgressUpdateDto, "enrollmentId">,
    enrollment: { userId: string },
  ) {
    const existingProgress = await tx.lessonProgress.findUnique({
      where: { enrollmentId_lessonId: { lessonId, enrollmentId } },
    });

    return existingProgress
      ? this.updateExistingProgress(tx, existingProgress, progressData)
      : this.createNewProgress(
          tx,
          lessonId,
          enrollmentId,
          progressData,
          enrollment.userId,
        );
  }

  private async updateExistingProgress(
    tx: Prisma.TransactionClient,
    existingProgress: LessonProgress,
    progressData: Omit<LessonProgressUpdateDto, "enrollmentId">,
  ) {
    const updateData = this.buildUpdateData(existingProgress, progressData);
    return await tx.lessonProgress.update({
      where: { id: existingProgress.id },
      data: updateData,
    });
  }

  private buildUpdateData(
    existingProgress: LessonProgress,
    progressData: Omit<LessonProgressUpdateDto, "enrollmentId">,
  ): Prisma.LessonProgressUpdateInput {
    return {
      isCompleted: progressData.isCompleted ?? existingProgress.isCompleted,
      progressPercentage:
        progressData.progressPercentage ?? existingProgress.progressPercentage,
      timeSpentSeconds:
        progressData.timeSpentSeconds !== undefined
          ? existingProgress.timeSpentSeconds + progressData.timeSpentSeconds
          : existingProgress.timeSpentSeconds,
      watchedSeconds:
        progressData.watchedSeconds !== undefined
          ? existingProgress.watchedSeconds + progressData.watchedSeconds
          : existingProgress.watchedSeconds,
      lastPositionSeconds:
        progressData.lastPositionSeconds ??
        existingProgress.lastPositionSeconds,
      completedAt:
        progressData.isCompleted && !existingProgress.isCompleted
          ? new Date()
          : existingProgress.completedAt,
    };
  }

  private async createNewProgress(
    tx: Prisma.TransactionClient,
    lessonId: string,
    enrollmentId: string,
    progressData: Omit<LessonProgressUpdateDto, "enrollmentId">,
    userId: string,
  ) {
    return await tx.lessonProgress.create({
      data: {
        lessonId,
        enrollmentId,
        userId,
        isCompleted: progressData.isCompleted ?? false,
        progressPercentage: progressData.progressPercentage ?? 0,
        timeSpentSeconds: progressData.timeSpentSeconds ?? 0,
        watchedSeconds: progressData.watchedSeconds ?? 0,
        lastPositionSeconds: progressData.lastPositionSeconds ?? 0,
        completedAt: progressData.isCompleted ? new Date() : null,
      },
    });
  }

  private calculateProgressPercentage(
    lessonProgress: LessonProgress[],
    totalLessons: number,
  ): number {
    const completedLessons = lessonProgress.filter((p) => p.isCompleted).length;
    return totalLessons > 0
      ? Math.round((completedLessons / totalLessons) * 100)
      : 0;
  }

  private async updateEnrollment(
    tx: Prisma.TransactionClient,
    enrollmentId: string,
    lessonId: string,
    progressPercentage: number,
    enrollment: { completedAt: Date | null },
  ) {
    return await tx.enrollment.update({
      where: { id: enrollmentId },
      data: {
        progressPercentage,
        lastLessonId: lessonId,
        lastAccessedAt: new Date(),
        ...(progressPercentage === 100 && !enrollment.completedAt
          ? { completedAt: new Date() }
          : {}),
      },
      include: { lessonProgress: true },
    });
  }

  /**
   * Mark a lesson as completed
   * @param lessonId Lesson ID
   * @param enrollmentId Enrollment ID
   * @returns The progress update result with previous and updated enrollment data
   */
  async markLessonCompleted(
    lessonId: string,
    enrollmentId: string,
  ): Promise<LessonProgressUpdateResult> {
    return await this.updateProgress(lessonId, enrollmentId, {
      isCompleted: true,
      progressPercentage: 100,
    });
  }

  /**
   * Get progress for a specific lesson in an enrollment
   * @param lessonId Lesson ID
   * @param enrollmentId Enrollment ID
   * @returns The lesson progress or null if not found
   */
  async getLessonProgress(
    lessonId: string,
    enrollmentId: string,
  ): Promise<LessonProgress | null> {
    return await this.prisma.lessonProgress.findUnique({
      where: {
        enrollmentId_lessonId: {
          lessonId,
          enrollmentId,
        },
      },
    });
  }

  /**
   * Get all progress records for an enrollment
   * @param enrollmentId Enrollment ID
   * @returns Array of lesson progress records
   */
  async getAllProgressForEnrollment(
    enrollmentId: string,
  ): Promise<LessonProgress[]> {
    return await this.prisma.lessonProgress.findMany({
      where: { enrollmentId },
    });
  }
}
