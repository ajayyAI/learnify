import { Injectable, Logger } from "@nestjs/common";
import { Lesson } from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import {
  CreateLessonDto,
  LessonQueryDto,
  ReorderLessonDto,
  StatusUpdateDto,
  UpdateLessonDto,
} from "./dto";
import { LessonStatusRepository } from "./repository/lesson-status.repository";
import { LessonRepository } from "./repository/lesson.repository";
import { ReorderLessonsResult } from "./types/lesson.types";

/**
 * Service for managing course lessons
 */
@Injectable()
export class LessonService {
  private readonly logger = new Logger(LessonService.name);

  constructor(
    private readonly lessonRepository: LessonRepository,
    private readonly lessonStatusRepository: LessonStatusRepository,
  ) {}

  /**
   * Create a new lesson
   * @param createLessonDto Lesson creation data
   * @returns The created lesson
   */
  async create(createLessonDto: CreateLessonDto): Promise<Lesson> {
    this.logger.log(
      `Creating lesson for chapter: ${createLessonDto.chapterId}`,
    );
    return await this.lessonRepository.create(createLessonDto);
  }

  /**
   * Get all lessons with optional filtering
   * @param query Query parameters for filtering and pagination
   * @param onlyPublished Whether to return only lessons from published courses/chapters
   * @returns Paginated list of lessons
   */
  async findAll(
    query: LessonQueryDto,
    onlyPublished: boolean,
  ): Promise<PaginatedResponse<Lesson>> {
    return await this.lessonRepository.findAll(query, onlyPublished);
  }

  /**
   * Find a lesson by its ID
   * @param id Lesson ID
   * @param onlyPublished Whether to only return published lessons
   * @param includeResources Whether to include lesson resources
   * @returns The lesson data
   */
  async findOne(
    id: string,
    onlyPublished: boolean,
    includeResources?: boolean,
  ): Promise<Lesson> {
    return await this.lessonRepository.findOne(
      id,
      onlyPublished,
      includeResources,
    );
  }

  /**
   * Update a lesson
   * @param id Lesson ID
   * @param updateLessonDto Updated lesson data
   * @returns The updated lesson
   */
  async update(id: string, updateLessonDto: UpdateLessonDto): Promise<Lesson> {
    this.logger.log(`Updating lesson: ${id}`);
    return await this.lessonRepository.update(id, updateLessonDto);
  }

  /**
   * Update lesson status (publish/unpublish)
   * @param id Lesson ID
   * @param statusUpdateDto Status update data
   * @returns The updated lesson
   */
  async updateStatus(
    id: string,
    statusUpdateDto: StatusUpdateDto,
  ): Promise<Lesson> {
    this.logger.log(`Updating lesson status: ${id}`);
    return await this.lessonStatusRepository.updateStatus(id, statusUpdateDto);
  }

  /**
   * Delete a lesson
   * @param id Lesson ID
   * @returns The deleted lesson
   */
  async remove(id: string): Promise<Lesson> {
    this.logger.log(`Removing lesson: ${id}`);
    return await this.lessonRepository.remove(id);
  }

  /**
   * Reorder lesson to a new position
   * More efficient than reordering all lessons when only one needs to be moved
   * @param reorderLessonDto Data with lesson ID, chapter ID, and new display order
   * @returns Result containing updated lessons and count
   */
  async reorderLesson(
    reorderLessonDto: ReorderLessonDto,
  ): Promise<ReorderLessonsResult> {
    this.logger.log(
      `Reordering lesson ${reorderLessonDto.lessonId} to position ${reorderLessonDto.newDisplayOrder}`,
    );
    return await this.lessonRepository.reorderLesson(reorderLessonDto);
  }
}
