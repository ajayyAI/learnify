import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  Course,
  CourseChapter,
  Lesson,
  Prisma,
  PublishStatus,
} from '@prisma/client';
import { FullCourse } from '../course.types';
import {
  type ChapterUpdateInput,
  type CurriculumUpdateInput,
  type LessonUpdateInput,
} from '../dto';
import { CourseTransformationService } from './course-transformation.service';

/**
 * Interface for analyzing curriculum changes in published courses
 */
interface CurriculumChangeAnalysis {
  hasOrderChanges: boolean;
  hasActiveEnrollments: boolean;
  hasContentChanges: boolean;
  newChapters: ChapterUpdateInput[];
  updatedChapters: Array<{
    existing: CourseChapter & { lessons: Lesson[] };
    updates: ChapterUpdateInput;
  }>;
  deletedChapters: string[];
  newLessons: Array<{
    chapterId: string;
    lesson: LessonUpdateInput;
  }>;
  updatedLessons: Array<{
    existing: Lesson;
    updates: LessonUpdateInput;
  }>;
  deletedLessons: string[];
}

/**
 * Service for handling curriculum structure updates with special handling for published courses
 */
@Injectable()
export class CurriculumUpdateService {
  private readonly logger = new Logger(CurriculumUpdateService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly transformationService: CourseTransformationService,
  ) {}

  /**
   * Update course curriculum structure
   * @param courseId - Course ID
   * @param data - Curriculum update data
   * @returns Updated course with curriculum
   */
  async updateCourseCurriculum(courseId: string, data: CurriculumUpdateInput) {
    this.logger.log(`Updating curriculum for course: ${courseId}`);

    // Validate course exists and get current state
    const course = await this.validateCourseAccess(courseId);

    if (course.status === PublishStatus.PUBLISHED) {
      return this.handlePublishedCourseCurriculumUpdate(courseId, data, course);
    }

    return this.handleDraftCourseCurriculumUpdate(courseId, data);
  }

  /**
   * Handle curriculum updates for draft courses (full flexibility)
   */
  private async handleDraftCourseCurriculumUpdate(
    courseId: string,
    data: CurriculumUpdateInput,
  ) {
    this.logger.log(`Handling draft course curriculum update: ${courseId}`);

    return await this.prisma.$transaction(async (tx) => {
      // For draft courses, we can do full replacement
      // Delete existing chapters and lessons (cascade will handle lessons)
      await tx.courseChapter.deleteMany({
        where: { courseId },
      });

      // Create new structure
      await this.createChaptersAndLessons(tx, courseId, data.chapters);

      // Update course metadata
      await tx.course.update({
        where: { id: courseId },
        data: {
          updatedAt: new Date(),
          lastContentUpdateAt: new Date(),
        },
      });

      // Return updated course
      return this.getUpdatedCourse(tx, courseId);
    });
  }

  /**
   * Handle curriculum updates for published courses (industry-standard restrictions)
   */
  private async handlePublishedCourseCurriculumUpdate(
    courseId: string,
    data: CurriculumUpdateInput,
    _course: Course,
  ) {
    this.logger.log(`Handling published course curriculum update: ${courseId}`);

    return await this.prisma.$transaction(async (tx) => {
      // Analyze what changes are being made
      const analysis = await this.analyzeCurriculumChanges(
        tx,
        courseId,
        data.chapters,
      );

      // Validate changes are allowed for published courses
      this.validatePublishedCourseChanges(courseId, analysis);

      // Apply incremental changes
      await this.applyIncrementalChanges(tx, courseId, analysis);

      // Update course metadata
      await tx.course.update({
        where: { id: courseId },
        data: {
          updatedAt: new Date(),
          lastContentUpdateAt: new Date(),
        },
      });

      this.logger.log(
        `Successfully updated published course curriculum: ${courseId}`,
      );
      return this.getUpdatedCourse(tx, courseId);
    });
  }

  /**
   * Analyze curriculum changes for published courses
   */
  private async analyzeCurriculumChanges(
    tx: Prisma.TransactionClient,
    courseId: string,
    newChapters: ChapterUpdateInput[],
  ): Promise<CurriculumChangeAnalysis> {
    // Get current curriculum structure
    const existingChapters = await tx.courseChapter.findMany({
      where: { courseId },
      include: { lessons: true },
      orderBy: { displayOrder: 'asc' },
    });

    // Check for active enrollments
    const enrollmentCount = await tx.enrollment.count({
      where: {
        courseId,
        status: { in: ['ACTIVE', 'PENDING'] },
      },
    });

    const hasActiveEnrollments = enrollmentCount > 0;

    // Analyze chapters
    const existingChapterIds = new Set(existingChapters.map((c) => c.id));
    const newChapterIds = new Set(
      newChapters.map((c) => c.id).filter(Boolean) as string[],
    );

    const newChaptersToCreate = newChapters.filter((c) => !c.id);
    const deletedChapters = existingChapters
      .filter((c) => !newChapterIds.has(c.id))
      .map((c) => c.id);

    const updatedChapters = newChapters
      .filter((c) => c.id && existingChapterIds.has(c.id))
      .map((updates) => {
        const existing = existingChapters.find((c) => c.id === updates.id);
        return { existing: existing, updates };
      });

    // Analyze lessons
    const allNewLessons: Array<{
      chapterId: string;
      lesson: LessonUpdateInput;
    }> = [];
    const allUpdatedLessons: Array<{
      existing: Lesson;
      updates: LessonUpdateInput;
    }> = [];
    const allDeletedLessons: string[] = [];

    for (const chapterUpdate of newChapters) {
      if (chapterUpdate.id) {
        const existingChapter = existingChapters.find(
          (c) => c.id === chapterUpdate.id,
        );
        if (existingChapter) {
          const existingLessonIds = new Set(
            existingChapter.lessons.map((l) => l.id),
          );
          const newLessonIds = new Set(
            chapterUpdate.lessons.map((l) => l.id).filter(Boolean) as string[],
          );

          // New lessons
          allNewLessons.push(
            ...chapterUpdate.lessons
              .filter((l) => !l.id)
              .map((lesson) => ({
                chapterId: chapterUpdate.id,
                lesson,
              })),
          );

          // Updated lessons
          allUpdatedLessons.push(
            ...chapterUpdate.lessons
              .filter((l) => l.id && existingLessonIds.has(l.id))
              .map((updates) => {
                const existing = existingChapter.lessons.find(
                  (l) => l.id === updates.id,
                );
                return { existing: existing, updates };
              }),
          );

          // Deleted lessons
          allDeletedLessons.push(
            ...existingChapter.lessons
              .filter((l) => !newLessonIds.has(l.id))
              .map((l) => l.id),
          );
        }
      }
    }

    // Check for order changes
    const hasOrderChanges = this.detectOrderChanges(
      existingChapters,
      newChapters,
    );

    // Check for content changes (title, description changes)
    const hasContentChanges =
      updatedChapters.some(
        ({ existing, updates }) =>
          existing.title !== updates.title ||
          existing.description !== updates.description,
      ) ||
      allUpdatedLessons.some(
        ({ existing, updates }) =>
          existing.title !== updates.title ||
          existing.description !== updates.description ||
          existing.isFreePreview !== updates.isFreePreview,
      );

    return {
      hasOrderChanges,
      hasActiveEnrollments,
      hasContentChanges,
      newChapters: newChaptersToCreate,
      updatedChapters,
      deletedChapters,
      newLessons: allNewLessons,
      updatedLessons: allUpdatedLessons,
      deletedLessons: allDeletedLessons,
    };
  }

  /**
   * Detect if there are order changes in chapters or lessons
   */
  private detectOrderChanges(
    existingChapters: (CourseChapter & { lessons: Lesson[] })[],
    newChapters: ChapterUpdateInput[],
  ): boolean {
    // Check chapter order changes
    const existingChapterOrder = existingChapters
      .filter((c) => newChapters.some((nc) => nc.id === c.id))
      .map((c) => c.id);

    const newChapterOrder = newChapters
      .filter((nc) => nc.id && existingChapters.some((c) => c.id === nc.id))
      .map((nc) => nc.id);

    if (
      JSON.stringify(existingChapterOrder) !== JSON.stringify(newChapterOrder)
    ) {
      return true;
    }

    // Check lesson order changes within chapters
    for (const newChapter of newChapters) {
      if (newChapter.id) {
        const existingChapter = existingChapters.find(
          (c) => c.id === newChapter.id,
        );
        if (existingChapter) {
          const existingLessonOrder = existingChapter.lessons
            .filter((l) => newChapter.lessons.some((nl) => nl.id === l.id))
            .map((l) => l.id);

          const newLessonOrder = newChapter.lessons
            .filter(
              (nl) =>
                nl.id && existingChapter.lessons.some((l) => l.id === nl.id),
            )
            .map((nl) => nl.id);

          if (
            JSON.stringify(existingLessonOrder) !==
            JSON.stringify(newLessonOrder)
          ) {
            return true;
          }
        }
      }
    }

    return false;
  }

  /**
   * Validate changes are allowed for published courses
   */
  private validatePublishedCourseChanges(
    courseId: string,
    analysis: CurriculumChangeAnalysis,
  ) {
    this.logger.debug(
      `Validating curriculum changes for published course: ${courseId}`,
    );

    // Rule 1: Cannot reorder chapters/lessons if there are active enrollments
    if (analysis.hasOrderChanges && analysis.hasActiveEnrollments) {
      this.logger.warn(
        `Curriculum reorder blocked for course ${courseId} due to active enrollments`,
      );
      throw new BadRequestException(
        'Cannot reorder chapters or lessons in a published course that has active student enrollments. ' +
          'This action can disrupt the learning experience for existing students. ',
      );
    }

    // Rule 2: Cannot delete chapters/lessons if there are active enrollments
    if (
      (analysis.deletedChapters.length > 0 ||
        analysis.deletedLessons.length > 0) &&
      analysis.hasActiveEnrollments
    ) {
      this.logger.warn(
        `Curriculum deletion blocked for course ${courseId} due to active enrollments`,
      );
      throw new BadRequestException(
        'Cannot delete chapters or lessons from a published course that has active student enrollments. ' +
          'This would break progress tracking for existing students. ' +
          'Please archive content instead of deleting it.',
      );
    }

    // Rule 3: Cannot change content type of a published lesson
    for (const lesson of analysis.updatedLessons) {
      if (
        lesson.existing.status === PublishStatus.PUBLISHED &&
        lesson.updates.contentType !== lesson.existing.contentType
      ) {
        this.logger.warn(
          `Attempted to change content type of published lesson ${lesson.existing.id} in course ${courseId}`,
        );
        throw new BadRequestException(
          `Cannot change the content type of a published lesson. Lesson: "${lesson.existing.title}"`,
        );
      }
    }

    // Rule 4: Limit the number of creations/deletions in one go
    const totalChanges =
      analysis.newChapters.length +
      analysis.deletedChapters.length +
      analysis.newLessons.length +
      analysis.deletedLessons.length;

    if (totalChanges > 30) {
      this.logger.warn(
        `Too many curriculum changes at once for course ${courseId}`,
      );
      throw new BadRequestException(
        'Too many changes submitted at once. Please save smaller batches of curriculum updates.',
      );
    }
  }

  /**
   * Apply incremental changes to published course
   */
  private async applyIncrementalChanges(
    tx: Prisma.TransactionClient,
    courseId: string,
    analysis: CurriculumChangeAnalysis,
  ): Promise<void> {
    // 1. Update existing chapters
    for (const { existing, updates } of analysis.updatedChapters) {
      await tx.courseChapter.update({
        where: { id: existing.id },
        data: {
          title: updates.title,
          description: updates.description,
          displayOrder: updates.displayOrder,
          updatedAt: new Date(),
        },
      });
    }

    // 2. Create new chapters
    for (const [_, newChapter] of analysis.newChapters.entries()) {
      const chapter = await tx.courseChapter.create({
        data: {
          courseId,
          title: newChapter.title,
          description: newChapter.description,
          displayOrder: newChapter.displayOrder,
        },
      });

      // Create lessons for new chapter
      await this.createLessonsForChapter(tx, chapter.id, newChapter.lessons);
    }

    // 3. Update existing lessons
    for (const { existing, updates } of analysis.updatedLessons) {
      await tx.lesson.update({
        where: { id: existing.id },
        data: {
          title: updates.title,
          description: updates.description,
          displayOrder: updates.displayOrder,
          isFreePreview: updates.isFreePreview,
          updatedAt: new Date(),
        },
      });
    }

    // 4. Create new lessons (start as DRAFT in published courses)
    for (const { chapterId, lesson } of analysis.newLessons) {
      await tx.lesson.create({
        data: {
          chapterId,
          title: lesson.title,
          description: lesson.description,
          contentType: lesson.contentType,
          displayOrder: lesson.displayOrder,
          isFreePreview: lesson.isFreePreview,
          status: PublishStatus.DRAFT, // New lessons in published courses start as draft
        },
      });
    }

    // 5. Handle deletions (only if no active enrollments)
    if (!analysis.hasActiveEnrollments) {
      // Delete lessons first (due to foreign key constraints)
      if (analysis.deletedLessons.length > 0) {
        await tx.lesson.deleteMany({
          where: { id: { in: analysis.deletedLessons } },
        });
      }

      // Delete chapters
      if (analysis.deletedChapters.length > 0) {
        await tx.courseChapter.deleteMany({
          where: { id: { in: analysis.deletedChapters } },
        });
      }
    }
  }

  /**
   * Create chapters and lessons for a course
   */
  private async createChaptersAndLessons(
    tx: Prisma.TransactionClient,
    courseId: string,
    chapters: ChapterUpdateInput[],
  ): Promise<void> {
    for (const chapterData of chapters) {
      const chapter = await tx.courseChapter.create({
        data: {
          courseId,
          title: chapterData.title,
          description: chapterData.description,
          displayOrder: chapterData.displayOrder,
        },
      });

      await this.createLessonsForChapter(tx, chapter.id, chapterData.lessons);
    }
  }

  /**
   * Create lessons for a chapter
   */
  private async createLessonsForChapter(
    tx: Prisma.TransactionClient,
    chapterId: string,
    lessons: LessonUpdateInput[],
  ): Promise<void> {
    for (const lessonData of lessons) {
      await tx.lesson.create({
        data: {
          chapterId,
          title: lessonData.title,
          description: lessonData.description,
          contentType: lessonData.contentType,
          displayOrder: lessonData.displayOrder,
          isFreePreview: lessonData.isFreePreview,
          status: PublishStatus.DRAFT,
        },
      });
    }
  }

  /**
   * Validate course exists and user has access
   */
  private async validateCourseAccess(courseId: string): Promise<Course> {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId, deletedAt: null },
      select: {
        id: true,
        status: true,
        title: true,
        creatorId: true,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return course as Course;
  }

  /**
   * Get updated course with full curriculum data
   */
  private async getUpdatedCourse(
    tx: Prisma.TransactionClient,
    courseId: string,
  ) {
    const updatedCourse = await tx.course.findUnique({
      where: { id: courseId },
      include: {
        category: true,
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            bio: true,
            headline: true,
          },
        },
        thumbnail: {
          select: {
            id: true,
            fileName: true,
            mimeType: true,
            objectKey: true,
            muxPlaybackId: true,
          },
        },
        promoVideo: {
          select: {
            id: true,
            fileName: true,
            mimeType: true,
            objectKey: true,
            muxPlaybackId: true,
            duration: true,
          },
        },
        chapters: {
          include: {
            lessons: {
              include: {
                mediaAsset: {
                  select: {
                    id: true,
                    fileName: true,
                    mimeType: true,
                    muxPlaybackId: true,
                    duration: true,
                  },
                },
                resources: {
                  include: {
                    asset: {
                      select: {
                        id: true,
                        fileName: true,
                        mimeType: true,
                        objectKey: true,
                      },
                    },
                  },
                },
              },
              orderBy: {
                displayOrder: 'asc',
              },
            },
          },
          orderBy: {
            displayOrder: 'asc',
          },
        },
        instructors: {
          include: {
            instructor: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
                bio: true,
                headline: true,
                website: true,
                socialLinks: true,
              },
            },
          },
          where: {
            status: 'ACCEPTED',
          },
          orderBy: {
            displayOrder: 'asc',
          },
        },
      },
    });

    return this.transformationService.transformCourseToResponse(
      updatedCourse as FullCourse,
    );
  }
}
