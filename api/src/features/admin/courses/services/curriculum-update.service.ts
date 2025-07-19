import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma, PublishStatus } from '@prisma/client';
import { FullCourse } from '../course.types';
import { CurriculumUpdateDto } from '../dto';
import { CourseTransformationService } from './course-transformation.service';

@Injectable()
export class CurriculumUpdateService {
  private readonly logger = new Logger(CurriculumUpdateService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly transformationService: CourseTransformationService,
  ) {}

  /**
   * Sync the entire curriculum structure to match the payload.
   * Only title/description/displayOrder/isFreePreview/contentType are touched.
   * Content JSON and mediaAssetId remain intact.
   */
  async updateCourseCurriculum(courseId: string, dto: CurriculumUpdateDto) {
    // Validate course exists upfront & fetch current status.
    const course = await this.prisma.course.findUnique({
      where: { id: courseId, deletedAt: null },
      select: { id: true, status: true },
    });

    if (!course) throw new NotFoundException('Course not found');

    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    await this.prisma.$transaction(async (tx) => {
      // Get existing chapters with lessons for quick lookup.
      const existingChapters = await tx.courseChapter.findMany({
        where: { courseId },
        include: { lessons: true },
      });

      const existingChapterMap = new Map<
        string,
        (typeof existingChapters)[0]
      >();
      existingChapters.forEach((c) => existingChapterMap.set(c.id, c));

      // Track which IDs we processed (to handle deletions).
      const processedChapterIds = new Set<string>();

      // Iterate through incoming chapters in order.
      for (
        let chapterIndex = 0;
        chapterIndex < dto.chapters.length;
        chapterIndex += 1
      ) {
        const chapterInput = dto.chapters[chapterIndex];
        const displayOrder = chapterIndex + 1;

        // Determine if we have an existing chapter ID.
        let chapterId: string | undefined;
        if (chapterInput.id && existingChapterMap.has(chapterInput.id)) {
          // Existing chapter – update selective fields.
          chapterId = chapterInput.id;
          await tx.courseChapter.update({
            where: { id: chapterId },
            data: {
              title: chapterInput.title.trim(),
              description: chapterInput.description?.trim() ?? null,
              displayOrder,
              updatedAt: new Date(),
            },
          });
        } else {
          // New chapter.
          const created = await tx.courseChapter.create({
            data: {
              courseId,
              title: chapterInput.title.trim(),
              description: chapterInput.description?.trim() ?? null,
              displayOrder,
            },
          });
          chapterId = created.id;
        }
        processedChapterIds.add(chapterId);

        // ------------------- LESSONS -------------------
        // Fetch lessons under this chapter (either previously fetched or fresh).
        const existingLessons =
          existingChapterMap.get(chapterId)?.lessons ??
          (await tx.lesson.findMany({
            where: { chapterId },
            include: { resources: true },
          }));
        const existingLessonMap = new Map<
          string,
          (typeof existingLessons)[0]
        >();
        existingLessons.forEach((l) => existingLessonMap.set(l.id, l));

        const processedLessonIds = new Set<string>();

        for (
          let lessonIndex = 0;
          lessonIndex < chapterInput.lessons.length;
          lessonIndex += 1
        ) {
          const lessonInput = chapterInput.lessons[lessonIndex];
          const lessonDisplayOrder = lessonIndex + 1;

          if (lessonInput.id && existingLessonMap.has(lessonInput.id)) {
            // Update selective lesson fields.
            const lessonId = lessonInput.id;
            const existingLesson = existingLessonMap.get(lessonId);

            // Prepare update data
            const updateData: Prisma.LessonUncheckedUpdateInput = {
              title: lessonInput.title.trim(),
              description: lessonInput.description?.trim() ?? null,
              contentType: lessonInput.contentType,
              isFreePreview: lessonInput.isFreePreview,
              displayOrder: lessonDisplayOrder,
              updatedAt: new Date(),
            };

            // Handle content cleanup when contentType changes for unpublished lessons
            if (
              existingLesson.contentType !== lessonInput.contentType &&
              existingLesson.status !== PublishStatus.PUBLISHED
            ) {
              this.logger.log(
                `Cleaning up content for lesson ${lessonId}: ${existingLesson.contentType} -> ${lessonInput.contentType}`,
              );

              // Clean up old content based on previous type
              if (existingLesson.contentType === 'VIDEO') {
                // Clear mediaAssetId when switching from VIDEO to DOCUMENT
                updateData.mediaAssetId = null;
              }

              // Always clear content JSON when switching types
              updateData.content = null;
            }

            await tx.lesson.update({
              where: { id: lessonId },
              data: updateData,
            });

            // Update lesson resources
            await this.updateLessonResources(
              tx,
              lessonId,
              lessonInput.resources || [],
            );

            processedLessonIds.add(lessonId);
          } else {
            // Create lesson (draft status by default).
            const createdLesson = await tx.lesson.create({
              data: {
                chapterId,
                title: lessonInput.title.trim(),
                description: lessonInput.description?.trim() ?? null,
                contentType: lessonInput.contentType,
                isFreePreview: lessonInput.isFreePreview,
                displayOrder: lessonDisplayOrder,
                status: PublishStatus.DRAFT,
              },
            });

            // Add resources to new lesson
            await this.updateLessonResources(
              tx,
              createdLesson.id,
              lessonInput.resources || [],
            );

            processedLessonIds.add(createdLesson.id);
          }
        }

        // Delete lessons that are no longer present.
        const lessonsToDelete = existingLessons.filter(
          (l) => !processedLessonIds.has(l.id),
        );
        if (lessonsToDelete.length) {
          await tx.lesson.deleteMany({
            where: { id: { in: lessonsToDelete.map((l) => l.id) } },
          });
        }
      }

      // Delete chapters (and cascade lessons) that were removed.
      const chaptersToDelete = existingChapters.filter(
        (c) => !processedChapterIds.has(c.id),
      );
      if (chaptersToDelete.length) {
        await tx.courseChapter.deleteMany({
          where: { id: { in: chaptersToDelete.map((c) => c.id) } },
        });
      }
    });

    this.logger.log(`Curriculum updated for course ${courseId}`);

    // Fetch and return the full updated course for the API response.
    const updatedCourse = await this.prisma.course.findUnique({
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
              orderBy: { displayOrder: 'asc' },
            },
          },
          orderBy: { displayOrder: 'asc' },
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
          where: { status: 'ACCEPTED' },
          orderBy: { displayOrder: 'asc' },
        },
      },
    });

    if (!updatedCourse)
      throw new NotFoundException('Course not found after update');

    return await this.transformationService.transformCourseToResponse(
      updatedCourse as FullCourse,
    );
  }

  /**
   * Updates resources for a specific lesson
   */
  private async updateLessonResources(
    tx: Prisma.TransactionClient,
    lessonId: string,
    resources: Array<{
      id?: string;
      type?: 'INTERNAL' | 'EXTERNAL';
      title?: string;
      assetId?: string;
      externalUrl?: string;
    }>,
  ) {
    // Delete all existing resources for this lesson
    await tx.lessonResource.deleteMany({
      where: { lessonId },
    });

    // Create new resources
    if (resources.length > 0) {
      const validResources = resources.filter(
        (resource) => resource.type && resource.title,
      );

      if (validResources.length > 0) {
        await tx.lessonResource.createMany({
          data: validResources.map((resource) => ({
            lessonId,
            title: resource.title!,
            resourceType: resource.type!,
            assetId: resource.assetId || null,
            externalUrl: resource.externalUrl || null,
          })),
        });
      }
    }
  }
}
