import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger } from "@nestjs/common";
import { Lesson, UserRole } from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import {
  CreateLessonDto,
  LessonQueryDto,
  ReorderLessonDto,
  StatusUpdateDto,
  UpdateLessonDto,
} from "./dto";
import { LessonRepository, LessonStatusRepository } from "./repository";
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
    private readonly prisma: PrismaService,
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
   * @param includeMedia Whether to include lesson media
   * @param userId User ID for authorization
   * @param userRole User role for authorization bypass (admins)
   * @returns The lesson data
   */
  async findOne(
    id: string,
    onlyPublished: boolean,
    includeResources?: boolean,
    includeMedia?: boolean,
    userId?: string,
    userRole?: UserRole,
  ): Promise<Lesson> {
    return await this.lessonRepository.findOne(
      id,
      onlyPublished,
      includeResources,
      includeMedia,
      userId,
      userRole,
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
   * Reorder lessons within a chapter
   * @param reorderLessonDto Data for reordering lessons
   * @returns Results of the reordering operation
   */
  async reorder(
    reorderLessonDto: ReorderLessonDto,
  ): Promise<ReorderLessonsResult> {
    this.logger.log(
      `Reordering lessons in chapter: ${reorderLessonDto.chapterId}`,
    );
    return await this.lessonRepository.reorder(reorderLessonDto);
  }
}
