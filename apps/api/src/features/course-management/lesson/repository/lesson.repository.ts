import { BaseRepository } from "@/core/repositories/base.repository";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ContentType, Lesson, Prisma, PublishStatus } from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import {
  CreateLessonDto,
  LessonQueryDto,
  ReorderLessonDto,
  UpdateLessonDto,
} from "../dto";
import { ReorderLessonsResult } from "../types/lesson.types";
import { validateLessonDocumentContent } from "../utils/lesson.utils";

/**
 * Repository for managing course lessons
 */
@Injectable()
export class LessonRepository extends BaseRepository {
  constructor(private readonly prisma: PrismaService) {
    super("LessonRepository");
  }

  /**
   * Create a new lesson
   * @param data The lesson data
   * @returns The created lesson
   * @throws NotFoundException if the chapter is not found
   */
  async create(data: CreateLessonDto): Promise<Lesson> {
    const chapter = await this.prisma.courseChapter.findUnique({
      where: { id: data.chapterId },
      include: { course: { select: { id: true } } },
    });

    if (!chapter) {
      throw new NotFoundException(
        `Chapter with ID '${data.chapterId}' not found`,
      );
    }

    // If displayOrder is not provided, get the next available one
    if (data.displayOrder === undefined) {
      const lastLesson = await this.prisma.lesson.findFirst({
        where: { chapterId: data.chapterId },
        orderBy: { displayOrder: "desc" },
      });

      data.displayOrder = lastLesson ? lastLesson.displayOrder + 1 : 0;
    } else {
      // Check if the display order is already in use
      await this.handleDisplayOrderConflict(data.chapterId, data.displayOrder);
    }

    // TODO: Handle the course properties with lesson creation

    const isDocumentType = data.contentType === ContentType.DOCUMENT;

    if (isDocumentType && data.content) {
      try {
        validateLessonDocumentContent(data.content, true);
      } catch (error) {
        throw new BadRequestException(
          `Cannot create lesson: ${error instanceof BadRequestException ? error.message : "Document validation failed"}`,
        );
      }
    }

    return this.prisma.lesson.create({
      data: {
        chapterId: data.chapterId,
        title: data.title,
        description: data.description,
        contentType: data.contentType,
        displayOrder: data.displayOrder,
        status: PublishStatus.DRAFT,
        isFreePreview: data.isFreePreview,
        content: data.content,
        durationSeconds: data.durationSeconds,
      },
    });
  }

  /**
   * Get paginated list of lessons with optional filtering
   * @param params Query parameters for filtering and pagination
   * @param onlyPublished Whether to return only published lessons
   * @returns Paginated list of lessons
   */
  async findAll(
    params: LessonQueryDto,
    onlyPublished: boolean,
  ): Promise<PaginatedResponse<Lesson>> {
    const {
      skip,
      take,
      orderByField,
      orderByDirection,
      chapterId,
      contentType,
      isFreePreview,
      includeContent,
      includeResources,
    } = params;

    const where: Prisma.LessonWhereInput = {};

    if (chapterId) {
      where.chapterId = chapterId;

      const chapter = await this.prisma.courseChapter.findUnique({
        where: { id: chapterId },
        include: { course: { select: { status: true } } },
      });

      if (!chapter) {
        throw new NotFoundException(`Chapter with ID '${chapterId}' not found`);
      }

      if (onlyPublished && chapter.course.status !== PublishStatus.PUBLISHED) {
        throw new ForbiddenException(
          "Access denied for lessons in unpublished courses",
        );
      }
    }

    if (onlyPublished) {
      where.status = PublishStatus.PUBLISHED;
      where.chapter = { course: { status: PublishStatus.PUBLISHED } };
    }

    if (contentType) {
      where.contentType = contentType;
    }

    if (isFreePreview !== undefined) {
      where.isFreePreview = isFreePreview;
    }

    const total = await this.prisma.lesson.count({ where });

    // Define the base select object with lesson fields
    const select: Prisma.LessonSelect = {
      id: true,
      chapterId: true,
      title: true,
      description: true,
      contentType: true,
      displayOrder: true,
      status: true,
      isFreePreview: true,
      durationSeconds: true,
      mediaAssetId: true,
      quizId: true,
      assignmentId: true,
      createdAt: true,
      updatedAt: true,
      publishedAt: true,
    };

    // Include content if requested
    if (includeContent) {
      select.content = true;
    }

    // Include resources with specific fields if requested
    if (includeResources) {
      select.resources = {
        select: {
          id: true,
          title: true,
          resourceType: true,
          externalUrl: true,
        },
      };
    }

    const query: Prisma.LessonFindManyArgs = {
      where,
      skip,
      take,
      orderBy: { [orderByField]: orderByDirection },
      select,
    };

    const items = await this.prisma.lesson.findMany(query);

    return this.createPaginatedResult(items, total, { skip, take });
  }

  /**
   * Find a lesson by its ID
   * @param id Lesson ID
   * @param onlyPublished Whether to only allow access to published lessons
   * @param includeResources Whether to include lesson resources
   * @returns The lesson data
   * @throws NotFoundException if the lesson is not found
   * @throws ForbiddenException if access is denied due to publication status
   */
  async findOne(
    id: string,
    onlyPublished: boolean,
    includeResources?: boolean,
  ): Promise<Lesson> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: {
        chapter: {
          select: {
            course: { select: { status: true } },
          },
        },
        resources: includeResources
          ? {
              select: {
                id: true,
                title: true,
                resourceType: true,
                externalUrl: true,
              },
            }
          : undefined,
      },
    });

    if (!lesson) {
      throw new NotFoundException(`Lesson with ID '${id}' not found`);
    }

    if (
      onlyPublished &&
      (lesson.status !== PublishStatus.PUBLISHED ||
        lesson.chapter.course.status !== PublishStatus.PUBLISHED)
    ) {
      throw new ForbiddenException(
        "Access denied for unpublished lesson or course",
      );
    }

    // Remove nested chapter data before returning
    const { chapter, ...lessonData } = lesson;
    return lessonData as Lesson;
  }

  /**
   * Update a lesson
   * @param id Lesson ID
   * @param data Updated lesson data
   * @returns The updated lesson
   * @throws NotFoundException if the lesson is not found
   */
  async update(id: string, data: UpdateLessonDto): Promise<Lesson> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: { chapter: true },
    });

    if (!lesson) {
      throw new NotFoundException(`Lesson with ID '${id}' not found`);
    }

    // Validate document content if it's being updated
    if (data.content && lesson.contentType === ContentType.DOCUMENT) {
      try {
        validateLessonDocumentContent(data.content, true);
      } catch (error) {
        throw new BadRequestException(
          `Cannot update lesson: ${error instanceof BadRequestException ? error.message : "Document validation failed"}`,
        );
      }
    }

    // If display order is changing, use the reordering logic
    if (
      data.displayOrder !== undefined &&
      data.displayOrder !== lesson.displayOrder
    ) {
      const reorderResult = await this.handleLessonReordering({
        lessonId: id,
        chapterId: lesson.chapterId,
        newDisplayOrder: data.displayOrder,
      });

      // Return the updated lesson from the reordered results
      const updatedLesson = reorderResult.updatedLessons.find(
        (l) => l.id === id,
      );

      // Apply other updates if there are any
      if (Object.keys(data).some((key) => key !== "displayOrder")) {
        const updateData: Prisma.LessonUpdateInput = { ...data };
        updateData.displayOrder = undefined;

        return this.prisma.lesson.update({
          where: { id },
          data: updateData,
        });
      }

      return updatedLesson;
    }

    // TODO: Handle the course properties with lesson update

    // If not changing display order, perform normal update
    return this.prisma.lesson.update({
      where: { id },
      data,
    });
  }

  /**
   * Delete a lesson
   * @param id Lesson ID
   * @returns The deleted lesson
   * @throws NotFoundException if the lesson is not found
   */
  async remove(id: string): Promise<Lesson> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      select: { chapterId: true },
    });

    if (!lesson) {
      throw new NotFoundException(`Lesson with ID '${id}' not found`);
    }

    // Step 1: Delete the lesson
    const deletedLesson = await this.prisma.lesson.delete({
      where: { id },
    });

    // TODO: Handle progress records for the deleted lesson
    // TODO: Handle resource deletion and asset deletion

    // Step 2: Reorder remaining lessons to ensure no gaps
    await this.normalizeDisplayOrders(lesson.chapterId);

    return deletedLesson;
  }

  /**
   * Reorder lesson to a new position
   * @param data Reordering data with lesson ID, chapter ID, and new display order
   * @returns Result containing updated lessons and count
   * @throws NotFoundException if the lesson or chapter is not found
   */
  async reorder(data: ReorderLessonDto): Promise<ReorderLessonsResult> {
    if (!data.lessonId) {
      throw new BadRequestException("Lesson ID is required for reordering");
    }

    return await this.handleLessonReordering({
      lessonId: data.lessonId,
      chapterId: data.chapterId,
      newDisplayOrder: data.newDisplayOrder,
    });
  }

  /**
   * Handle changing a lesson's display order with proper reordering of affected lessons
   * @param data Object containing lessonId, chapterId, and newDisplayOrder
   * @returns Result containing updated lessons and count
   */
  private async handleLessonReordering(data: {
    lessonId: string;
    chapterId: string;
    newDisplayOrder: number;
  }): Promise<ReorderLessonsResult> {
    const { lessonId, chapterId, newDisplayOrder } = data;

    // Validate chapter exists
    const chapter = await this.prisma.courseChapter.findUnique({
      where: { id: chapterId },
      select: { id: true },
    });

    if (!chapter) {
      throw new NotFoundException(`Chapter with ID '${chapterId}' not found`);
    }

    // Verify lesson exists and belongs to the chapter
    const lesson = await this.prisma.lesson.findFirst({
      where: {
        id: lessonId,
        chapterId,
      },
    });

    if (!lesson) {
      throw new NotFoundException(
        `Lesson with ID '${lessonId}' not found or doesn't belong to the chapter`,
      );
    }

    // If the new order is the same as current, no need to update
    if (lesson.displayOrder === newDisplayOrder) {
      return {
        updatedLessons: [lesson],
        count: 1,
      };
    }

    // Determine the direction of movement
    const moveDirection = newDisplayOrder > lesson.displayOrder ? "up" : "down";
    const orderOperation =
      moveDirection === "up"
        ? { gte: lesson.displayOrder + 1, lte: newDisplayOrder }
        : { gte: newDisplayOrder, lte: lesson.displayOrder - 1 };

    // Use a transaction to ensure atomic updates
    await this.prisma.$transaction([
      // First, shift affected lessons to make space for the target lesson
      this.prisma.lesson.updateMany({
        where: {
          chapterId,
          displayOrder: orderOperation,
        },
        data: {
          displayOrder: {
            [moveDirection === "up" ? "decrement" : "increment"]: 1,
          },
        },
      }),

      // Then update the target lesson's display order
      this.prisma.lesson.update({
        where: { id: lessonId },
        data: { displayOrder: newDisplayOrder },
      }),
    ]);

    // Fetch all affected lessons for the response
    const affectedLessons = await this.prisma.lesson.findMany({
      where: {
        chapterId,
        OR: [{ id: lessonId }, { displayOrder: orderOperation }],
      },
    });

    return {
      updatedLessons: affectedLessons,
      count: affectedLessons.length,
    };
  }

  /**
   * Handle display order conflicts by shifting existing lessons
   * @param chapterId Chapter ID
   * @param targetOrder The desired display order
   * @param excludeId Optional lesson ID to exclude from conflict check
   */
  private async handleDisplayOrderConflict(
    chapterId: string,
    targetOrder: number,
    excludeId?: string,
  ): Promise<void> {
    const conflictingLesson = await this.prisma.lesson.findFirst({
      where: {
        chapterId,
        displayOrder: targetOrder,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });

    if (conflictingLesson) {
      // Shift all lessons with display order >= targetOrder up by one
      await this.prisma.lesson.updateMany({
        where: {
          chapterId,
          displayOrder: { gte: targetOrder },
          ...(excludeId ? { id: { not: excludeId } } : {}),
        },
        data: {
          displayOrder: { increment: 1 },
        },
      });
    }
  }

  /**
   * Normalize display orders for lessons in a chapter to ensure they are sequential
   * @param chapterId Chapter ID
   */
  private async normalizeDisplayOrders(chapterId: string): Promise<void> {
    // Get all lessons for the chapter ordered by display order
    const lessons = await this.prisma.lesson.findMany({
      where: { chapterId },
      orderBy: { displayOrder: "asc" },
      select: { id: true },
    });

    // Update each lesson with a normalized display order (0, 1, 2, ...)
    await this.prisma.$transaction(
      lessons.map((lesson, index) =>
        this.prisma.lesson.update({
          where: { id: lesson.id },
          data: { displayOrder: index },
        }),
      ),
    );
  }
}
