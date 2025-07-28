import { CertificateService } from '@/features/course-management/certificate/certificate.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { EnrollmentStatus, PublishStatus } from '@prisma/client';
import { PROGRESS_THRESHOLD_PERCENTAGE } from '../constants';
import { UpdateLessonProgressDto } from '../dto/update-lesson-progress.dto';
import { UserProgress } from '../interfaces/watching.interface';

@Injectable()
export class ProgressTrackingService {
  private readonly logger = new Logger(ProgressTrackingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly certificateService: CertificateService,
  ) {}

  /**
   * Get the last accessed lesson ID for a course
   * @param courseSlug - Course slug
   * @param userId - Optional user ID. If not provided, will return the first lesson
   * @returns The last accessed lesson ID or the first lesson ID if no progress exists
   */
  async getLastAccessedLessonId(
    courseSlug: string,
    userId?: string,
  ): Promise<{ lessonId: string; isFirstLesson: boolean }> {
    // First, get the course to verify it exists and get its ID
    const course = await this.prisma.course.findUnique({
      where: { slug: courseSlug },
      select: { id: true },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Only check for user's last accessed lesson if userId is provided
    if (userId) {
      const enrollment = await this.prisma.enrollment.findFirst({
        where: {
          userId,
          courseId: course.id,
          status: { in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.COMPLETED] },
        },
        select: {
          lastLessonId: true,
        },
      });

      // If user has a last accessed lesson, return it
      if (enrollment?.lastLessonId) {
        return { lessonId: enrollment.lastLessonId, isFirstLesson: false };
      }
    }

    // If no last accessed lesson, get the first lesson of the course
    const firstLesson = await this.prisma.lesson.findFirst({
      where: {
        chapter: {
          courseId: course.id,
        },
        status: PublishStatus.PUBLISHED,
      },
      orderBy: [{ chapter: { displayOrder: 'asc' } }, { displayOrder: 'asc' }],
      select: {
        id: true,
      },
    });

    if (!firstLesson) {
      throw new NotFoundException('No lessons found for this course');
    }

    return { lessonId: firstLesson.id, isFirstLesson: true };
  }

  async getUserProgress(
    courseId: string,
    userId: string,
  ): Promise<UserProgress> {
    // First, get the enrollment with minimal fields
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId,
        courseId,
        status: { in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.COMPLETED] },
      },
      select: {
        id: true,
        lastLessonId: true,
        enrolledAt: true,
        completedAt: true,
        expiresAt: true,
        lastAccessedAt: true,
      },
    });

    if (!enrollment) throw new NotFoundException('User is not enrolled');

    // Get counts of published lessons and completed lessons
    const [totalPublishedLessons, completedPublishedLessons] =
      await Promise.all([
        this.prisma.lesson.count({
          where: {
            chapter: { courseId },
            status: PublishStatus.PUBLISHED,
          },
        }),
        this.prisma.lessonProgress.count({
          where: {
            enrollmentId: enrollment.id,
            isCompleted: true,
            lesson: {
              status: PublishStatus.PUBLISHED,
            },
          },
        }),
      ]);

    // Calculate accurate progress percentage
    const progressPercentage =
      totalPublishedLessons > 0
        ? Math.min(
            100,
            Math.round(
              (completedPublishedLessons / totalPublishedLessons) * 100,
            ),
          )
        : 0;

    return {
      enrollmentId: enrollment.id,
      courseId,
      completedLessons: completedPublishedLessons,
      totalLessons: totalPublishedLessons,
      progressPercentage,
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
    if (!lesson) throw new NotFoundException('Lesson not found');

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
      throw new NotFoundException('User is not enrolled in this course');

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

      // 3b – Get all published lessons for the course
      const totalPublishedLessons = await tx.lesson.count({
        where: {
          chapter: { courseId: lesson.chapter.courseId },
          status: PublishStatus.PUBLISHED,
        },
      });

      // 3c – Get completed lessons for this enrollment
      const completedLessons = await tx.lessonProgress.count({
        where: {
          enrollmentId: enrollment.id,
          isCompleted: true,
          lesson: {
            status: PublishStatus.PUBLISHED,
          },
        },
      });

      // 3d – Calculate course progress percentage
      const courseProgress =
        totalPublishedLessons > 0
          ? Math.min(
              100,
              Math.round((completedLessons / totalPublishedLessons) * 100),
            )
          : 0;

      // 3e – Determine if course is completed
      const nowCompleted =
        totalPublishedLessons > 0 &&
        completedLessons === totalPublishedLessons &&
        enrollment.status !== EnrollmentStatus.COMPLETED;

      // 3f – Update enrollment
      await tx.enrollment.update({
        where: { id: enrollment.id },
        data: {
          progressPercentage: courseProgress,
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
      this.certificateService
        .checkAndIssueCertificate(enrollment.id)
        .catch((err) =>
          this.logger.error(
            `Async certificate issuance failed for enrollment ${enrollment.id}: ${err.message}`,
            err.stack,
          ),
        );
    }
  }
}
