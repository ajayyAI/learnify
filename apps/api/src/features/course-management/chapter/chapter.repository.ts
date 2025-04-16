import { BaseRepository } from "@/core/repositories/base.repository";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { CourseChapter, Prisma, PublishStatus } from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import {
  ChapterQueryDto,
  CreateChapterDto,
  ReorderChapterDto,
  UpdateChapterDto,
} from "./dto";
import { ReorderChaptersResult } from "./types/chapter.types";

/**
 * Repository for managing course chapters
 */
@Injectable()
export class ChapterRepository extends BaseRepository {
  constructor(private readonly prisma: PrismaService) {
    super("ChapterRepository");
  }

  /**
   * Create a new chapter
   * @param data The chapter data
   * @returns The created chapter
   * @throws NotFoundException if the course is not found
   */
  async create(data: CreateChapterDto): Promise<CourseChapter> {
    const course = await this.prisma.course.findUnique({
      where: { id: data.courseId, deletedAt: null },
    });

    if (!course) {
      throw new NotFoundException(
        `Course with ID '${data.courseId}' not found`,
      );
    }

    // If displayOrder is not provided, get the next available one
    if (data.displayOrder === undefined) {
      const lastChapter = await this.prisma.courseChapter.findFirst({
        where: { courseId: data.courseId },
        orderBy: { displayOrder: "desc" },
      });

      data.displayOrder = lastChapter ? lastChapter.displayOrder + 1 : 0;
    } else {
      // Check if the display order is already in use
      await this.handleDisplayOrderConflict(data.courseId, data.displayOrder);
    }

    return this.prisma.courseChapter.create({
      data: {
        courseId: data.courseId,
        title: data.title,
        description: data.description,
        displayOrder: data.displayOrder,
      },
    });
  }

  /**
   * Get paginated list of chapters with optional filtering
   * @param params Query parameters for filtering and pagination
   * @returns Paginated list of chapters
   * @throws NotFoundException if the specified course is not found
   */
  async findAll(
    params: ChapterQueryDto,
    onlyPublished: boolean,
  ): Promise<PaginatedResponse<CourseChapter>> {
    const {
      skip,
      take,
      orderByField,
      orderByDirection,
      courseId,
      includeLessons,
    } = params;

    const where: Prisma.CourseChapterWhereInput = {};

    if (courseId) {
      where.courseId = courseId;

      const course = await this.prisma.course.findUnique({
        where: { id: courseId, deletedAt: null },
        select: { id: true, status: true },
      });

      if (!course) {
        throw new NotFoundException(`Course with ID '${courseId}' not found`);
      }

      if (onlyPublished && course.status !== PublishStatus.PUBLISHED) {
        throw new ForbiddenException(
          "Access denied for unpublished course chapters",
        );
      }
    } else if (onlyPublished) {
      where.course = { status: PublishStatus.PUBLISHED };
    }

    const total = await this.prisma.courseChapter.count({ where });

    const query: Prisma.CourseChapterFindManyArgs = {
      where,
      skip,
      take,
      orderBy: {
        [orderByField]: orderByDirection,
        displayOrder: orderByDirection,
      },
    };

    if (includeLessons) {
      query.include = {
        lessons: {
          ...(onlyPublished && { where: { status: PublishStatus.PUBLISHED } }),
          select: {
            id: true,
            title: true,
            description: true,
            displayOrder: true,
            contentType: true,
            status: true,
            isFreePreview: true,
            content: true,
            mediaAssetId: true,
          },
          orderBy: { displayOrder: orderByDirection },
        },
      };
    }

    const items = await this.prisma.courseChapter.findMany(query);

    return this.createPaginatedResult(items, total, { skip, take });
  }

  /**
   * Find a chapter by its ID
   * @param id Chapter ID
   * @param includeLessons Whether to include lessons in the result
   * @returns The chapter data
   * @throws NotFoundException if the chapter is not found
   */
  async findOne(id: string, onlyPublished: boolean): Promise<CourseChapter> {
    const chapter = await this.prisma.courseChapter.findUnique({
      where: { id },
      include: { course: { select: { status: true } } },
    });

    if (!chapter) {
      throw new NotFoundException(`Chapter with ID '${id}' not found`);
    }

    if (onlyPublished && chapter.course.status !== PublishStatus.PUBLISHED) {
      throw new ForbiddenException(
        "Access denied for unpublished course chapters",
      );
    }
    chapter.course = undefined;

    return chapter;
  }

  /**
   * Update a chapter
   * @param id Chapter ID
   * @param data Updated chapter data
   * @returns The updated chapter
   * @throws NotFoundException if the chapter is not found
   */
  async update(id: string, data: UpdateChapterDto): Promise<CourseChapter> {
    const chapter = await this.prisma.courseChapter.findUnique({
      where: { id },
    });

    if (!chapter) {
      throw new NotFoundException(`Chapter with ID '${id}' not found`);
    }

    // If display order is changing, use the reordering logic
    if (
      data.displayOrder !== undefined &&
      data.displayOrder !== chapter.displayOrder
    ) {
      const reorderResult = await this.handleChapterReordering({
        chapterId: id,
        courseId: chapter.courseId,
        newDisplayOrder: data.displayOrder,
      });

      // Return the updated chapter from the reordered results
      const updatedChapter = reorderResult.updatedChapters.find(
        (ch) => ch.id === id,
      );

      // Apply other updates if there are any
      if (Object.keys(data).some((key) => key !== "displayOrder")) {
        const updateData = { ...data };
        updateData.displayOrder = undefined; // Remove displayOrder since it's already been updated

        return this.prisma.courseChapter.update({
          where: { id },
          data: updateData,
        });
      }

      return updatedChapter;
    }

    // If not changing display order, perform normal update
    return this.prisma.courseChapter.update({
      where: { id },
      data,
    });
  }

  /**
   * Delete a chapter
   * @param id Chapter ID
   * @returns The deleted chapter
   * @throws NotFoundException if the chapter is not found
   */
  async remove(id: string): Promise<CourseChapter> {
    const chapter = await this.prisma.courseChapter.findUnique({
      where: { id },
      select: { lessons: true, courseId: true },
    });

    if (!chapter) {
      throw new NotFoundException(`Chapter with ID '${id}' not found`);
    }

    if (chapter.lessons.length > 0) {
      throw new BadRequestException(
        `Chapter with ID '${id}' cannot be deleted because it contains lessons`,
      );
    }

    // Step 1: Delete the chapter
    const deletedChapter = await this.prisma.courseChapter.delete({
      where: { id },
    });

    // Step 2: Reorder remaining chapters to ensure no gaps
    await this.normalizeDisplayOrders(chapter.courseId);

    return deletedChapter;
  }

  /**
   * Reorder chapter to a new position
   * More efficient than reordering all chapters when only one needs to be moved
   * @param data Reordering data with chapter ID, course ID, and new display order
   * @returns Result containing updated chapters and count
   * @throws NotFoundException if the chapter is not found
   * @throws ForbiddenException if the course is published
   */
  async reorderChapter(
    data: ReorderChapterDto,
  ): Promise<ReorderChaptersResult> {
    if (!data.chapterId) {
      throw new BadRequestException("Chapter ID is required for reordering");
    }

    return await this.handleChapterReordering({
      chapterId: data.chapterId,
      courseId: data.courseId,
      newDisplayOrder: data.newDisplayOrder,
    });
  }

  /**
   * Handle changing a chapter's display order with proper reordering of affected chapters
   * This is a reusable method that can be used by both update and reorder functions
   * @param data Object containing chapterId, courseId, and newDisplayOrder
   * @returns Result containing updated chapters and count
   */
  private async handleChapterReordering(data: {
    chapterId: string;
    courseId: string;
    newDisplayOrder: number;
  }): Promise<ReorderChaptersResult> {
    const { chapterId, courseId, newDisplayOrder } = data;

    // Validate course exists
    const course = await this.prisma.course.findUnique({
      where: { id: courseId, deletedAt: null },
      select: { id: true, status: true },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID '${courseId}' not found`);
    }

    // Verify chapter exists and belongs to the course
    const chapter = await this.prisma.courseChapter.findFirst({
      where: {
        id: chapterId,
        courseId,
      },
    });

    if (!chapter) {
      throw new NotFoundException(
        `Chapter with ID '${chapterId}' not found or doesn't belong to the course`,
      );
    }

    // If the new order is the same as current, no need to update
    if (chapter.displayOrder === newDisplayOrder) {
      return {
        updatedChapters: [chapter],
        count: 1,
      };
    }

    // Determine the direction of movement
    const moveDirection =
      newDisplayOrder > chapter.displayOrder ? "up" : "down";
    const orderOperation =
      moveDirection === "up"
        ? { gte: chapter.displayOrder + 1, lte: newDisplayOrder }
        : { gte: newDisplayOrder, lte: chapter.displayOrder - 1 };

    // Use a transaction to ensure atomic updates
    await this.prisma.$transaction([
      // First, shift affected chapters to make space for the target chapter
      this.prisma.courseChapter.updateMany({
        where: {
          courseId,
          displayOrder: orderOperation,
        },
        data: {
          displayOrder: {
            [moveDirection === "up" ? "decrement" : "increment"]: 1,
          },
        },
      }),

      // Then update the target chapter's display order
      this.prisma.courseChapter.update({
        where: { id: chapterId },
        data: { displayOrder: newDisplayOrder },
      }),
    ]);

    // Fetch all affected chapters for the response
    const affectedChapters = await this.prisma.courseChapter.findMany({
      where: {
        courseId,
        OR: [{ id: chapterId }, { displayOrder: orderOperation }],
      },
    });

    return {
      updatedChapters: affectedChapters,
      count: affectedChapters.length,
    };
  }

  /**
   * Handle display order conflicts by shifting existing chapters
   * @param courseId Course ID
   * @param targetOrder The desired display order
   * @param excludeId Optional chapter ID to exclude from conflict check
   */
  private async handleDisplayOrderConflict(
    courseId: string,
    targetOrder: number,
    excludeId?: string,
  ): Promise<void> {
    const conflictingChapter = await this.prisma.courseChapter.findFirst({
      where: {
        courseId,
        displayOrder: targetOrder,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });

    if (conflictingChapter) {
      // Shift all chapters with display order >= targetOrder up by one
      await this.prisma.courseChapter.updateMany({
        where: {
          courseId,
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
   * Normalize display orders for a course to ensure they are sequential
   * @param courseId Course ID
   */
  private async normalizeDisplayOrders(courseId: string): Promise<void> {
    // Get all chapters for the course ordered by display order
    const chapters = await this.prisma.courseChapter.findMany({
      where: { courseId },
      orderBy: { displayOrder: "asc" },
      select: { id: true },
    });

    // Update each chapter with a normalized display order (0, 1, 2, ...)
    await this.prisma.$transaction(
      chapters.map((chapter, index) =>
        this.prisma.courseChapter.update({
          where: { id: chapter.id },
          data: { displayOrder: index },
        }),
      ),
    );
  }
}
