import { Injectable, Logger } from "@nestjs/common";
import { Lesson, LessonProgress } from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import {
  CreateLessonDto,
  LessonProgressUpdateDto,
  LessonQueryDto,
  ReorderLessonDto,
  StatusUpdateDto,
  UpdateLessonDto,
} from "./dto";
import {
  LessonProgressRepository,
  LessonRepository,
  LessonStatusRepository,
} from "./repository";
import { LessonProgressUpdateResult } from "./types/lesson-progress.types";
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
    private readonly lessonProgressRepository: LessonProgressRepository,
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

  /**
   * Update progress for a specific lesson
   * @param lessonId Lesson ID
   * @param progressData Progress update data
   * @returns The lesson progress update result
   */
  async updateProgress(
    lessonId: string,
    progressData: LessonProgressUpdateDto,
  ): Promise<LessonProgressUpdateResult> {
    this.logger.log(`Updating progress for lesson: ${lessonId}`);

    if (progressData.timeSpentSeconds) {
      this.logger.debug(
        `Time spent update: ${progressData.timeSpentSeconds} seconds`,
      );
    }

    if (progressData.watchedSeconds) {
      this.logger.debug(
        `Watched seconds update: ${progressData.watchedSeconds} seconds`,
      );
    }

    return await this.lessonProgressRepository.updateProgress(
      lessonId,
      progressData.enrollmentId,
      progressData,
    );
  }

  /**
   * Mark a lesson as completed
   * @param lessonId Lesson ID
   * @param enrollmentId Enrollment ID
   * @returns The lesson progress update result
   */
  async markLessonCompleted(
    lessonId: string,
    enrollmentId: string,
  ): Promise<LessonProgressUpdateResult> {
    this.logger.log(
      `Marking lesson ${lessonId} as completed for enrollment ${enrollmentId}`,
    );
    return await this.lessonProgressRepository.markLessonCompleted(
      lessonId,
      enrollmentId,
    );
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
    return await this.lessonProgressRepository.getLessonProgress(
      lessonId,
      enrollmentId,
    );
  }

  /**
   * Get all progress records for an enrollment
   * @param enrollmentId Enrollment ID
   * @returns Array of lesson progress records
   */
  async getAllProgressForEnrollment(
    enrollmentId: string,
  ): Promise<LessonProgress[]> {
    return await this.lessonProgressRepository.getAllProgressForEnrollment(
      enrollmentId,
    );
  }
}
