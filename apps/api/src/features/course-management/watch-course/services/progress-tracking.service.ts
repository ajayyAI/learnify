import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { EnrollmentStatus, PublishStatus } from "@prisma/client";
import { PROGRESS_THRESHOLD_PERCENTAGE } from "../constants";
import { UpdateLessonProgressDto } from "../dto/update-lesson-progress.dto";
import { UserProgress } from "../interfaces/watching.interface";
import { CertificateHandlingService } from "./certificate-handling.service";

@Injectable()
export class ProgressTrackingService {
  private readonly logger = new Logger(ProgressTrackingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly certificateService: CertificateHandlingService,
  ) {}

  async getUserProgress(
    courseId: string,
    userId: string,
  ): Promise<UserProgress> {
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId,
        courseId,
        status: { in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.COMPLETED] },
      },
      select: {
        id: true,
        progressPercentage: true,
        lastLessonId: true,
        enrolledAt: true,
        completedAt: true,
        expiresAt: true,
        lastAccessedAt: true,
        lessonProgress: {
          select: {
            isCompleted: true,
            progressPercentage: true,
            updatedAt: true,
          },
        },
      },
    });

    if (!enrollment) throw new NotFoundException("User is not enrolled");

    const totalLessons = await this.prisma.lesson.count({
      where: {
        chapter: { courseId },
        status: PublishStatus.PUBLISHED,
      },
    });

    let completedLessons = 0;
    let totalProgress = 0;

    enrollment.lessonProgress.forEach((p) => {
      if (p.isCompleted) completedLessons++;
      totalProgress += p.progressPercentage;
    });

    const average =
      enrollment.lessonProgress.length > 0
        ? Math.round(totalProgress / enrollment.lessonProgress.length)
        : 0;

    return {
      enrollmentId: enrollment.id,
      courseId,
      completedLessons,
      totalLessons,
      progressPercentage: enrollment.progressPercentage || average,
      lastAccessedAt: enrollment.lastAccessedAt.toISOString(),
      lastLessonId: enrollment.lastLessonId,
      enrolledAt: enrollment.enrolledAt.toISOString(),
      completedAt: enrollment.completedAt?.toISOString() || null,
      expiresAt: enrollment.expiresAt?.toISOString() || null,
    };
  }

  /** Upsert lesson progress, aggregate course, issue certs */
  async upsertProgress(
    userId: string,
    lessonId: string,
    dto: UpdateLessonProgressDto,
  ) {
    /* ---------- 1. Fetch context (lesson, enrollment, existing progress) ---------- */
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: {
        durationSeconds: true,
        chapter: { select: { courseId: true } },
      },
    });
    if (!lesson) throw new NotFoundException("Lesson not found");

    const enrollment = await this.prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId: lesson.chapter.courseId,
        },
      },
      select: {
        id: true,
        status: true,
        certificate: { select: { id: true } },
      },
    });
    if (!enrollment)
      throw new NotFoundException("User is not enrolled in this course");

    const existing = await this.prisma.lessonProgress.findUnique({
      where: {
        enrollmentId_lessonId: {
          enrollmentId: enrollment.id,
          lessonId,
        },
      },
    });

    if (
      lesson?.durationSeconds &&
      dto.durationSeconds &&
      Math.abs(dto.durationSeconds - lesson.durationSeconds) > 2
    ) {
      this.logger.warn(
        `Duration mismatch for lesson ${lessonId}: client=${dto.durationSeconds}, db=${lesson.durationSeconds}`,
      );
    }

    const lessonDuration =
      lesson.durationSeconds && lesson.durationSeconds > 0
        ? lesson.durationSeconds
        : dto.durationSeconds;

    // progressPercentage: never drop existing, never exceed 100
    const incomingProgress = Math.min(dto.progressPercentage, 100);
    const finalProgress = existing
      ? Math.max(existing.progressPercentage, incomingProgress)
      : incomingProgress;

    // lastPositionSeconds: cap to lessonDuration (if known)
    const incomingPosition =
      dto.lastPositionSeconds ?? existing?.lastPositionSeconds ?? 0;
    const finalPosition =
      lessonDuration !== undefined
        ? Math.min(incomingPosition, lessonDuration)
        : incomingPosition;

    // scrollPercent: cap 0-100; prefer latest if provided
    const finalScroll =
      dto.scrollPercent !== undefined
        ? Math.min(dto.scrollPercent, 100)
        : (existing?.scrollPercent ?? null);

    // completion flag
    const lessonCompleted =
      existing?.isCompleted || finalProgress >= PROGRESS_THRESHOLD_PERCENTAGE;

    /* ---------- 3. Persist changes + aggregate course ---------- */
    let shouldIssueCertificate = false;

    // biome-ignore  lint/complexity/noExcessiveCognitiveComplexity: no explanation
    await this.prisma.$transaction(async (tx) => {
      // 3a – Upsert lesson progress
      await tx.lessonProgress.upsert({
        where: {
          enrollmentId_lessonId: {
            enrollmentId: enrollment.id,
            lessonId,
          },
        },
        create: {
          enrollmentId: enrollment.id,
          lessonId,
          userId,
          progressPercentage: finalProgress,
          lastPositionSeconds: finalPosition,
          scrollPercent: finalScroll,
          isCompleted: lessonCompleted,
          completedAt: lessonCompleted ? new Date() : null,
        },
        update: {
          progressPercentage: finalProgress,
          lastPositionSeconds: finalPosition,
          scrollPercent: finalScroll,
          isCompleted: lessonCompleted,
          completedAt:
            lessonCompleted && !existing?.isCompleted
              ? new Date()
              : existing?.completedAt,
          updatedAt: new Date(),
        },
      });

      /* 3a-bis – back-fill duration once, if it was missing */
      if (!lesson.durationSeconds && lessonDuration) {
        await tx.lesson.update({
          where: { id: lessonId },
          data: { durationSeconds: lessonDuration },
        });
      }

      // 3b – Re-calculate course aggregate
      const { _avg } = await tx.lessonProgress.aggregate({
        where: { enrollmentId: enrollment.id },
        _avg: { progressPercentage: true },
      });
      const coursePercent = Math.min(
        100,
        Math.round(_avg.progressPercentage ?? 0),
      );

      const nowCompleted =
        coursePercent >= PROGRESS_THRESHOLD_PERCENTAGE &&
        enrollment.status !== EnrollmentStatus.COMPLETED;

      await tx.enrollment.update({
        where: { id: enrollment.id },
        data: {
          progressPercentage: coursePercent,
          lastLessonId: lessonId,
          lastAccessedAt: new Date(),
          status: nowCompleted
            ? EnrollmentStatus.COMPLETED
            : EnrollmentStatus.ACTIVE,
          completedAt: nowCompleted ? new Date() : null,
        },
      });

      if (nowCompleted && !enrollment.certificate)
        shouldIssueCertificate = true;
    });

    /* ---------- 4. Fire certificate issuance (out of tx) ---------- */
    if (shouldIssueCertificate) {
      this.logger.log(
        `Initiating certificate issuance for enrollment ${enrollment.id}`,
      );
      this.certificateService.checkAndIssueCertificateAsync(enrollment.id);
    }
  }
}
