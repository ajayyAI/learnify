import { Injectable, Logger } from "@nestjs/common";
import { CourseChapter } from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import { ChapterRepository } from "./chapter.repository";
import {
  ChapterQueryDto,
  CreateChapterDto,
  ReorderChapterDto,
  UpdateChapterDto,
} from "./dto";
import { ReorderChaptersResult } from "./types/chapter.types";

/**
 * Service for managing course chapters
 */
@Injectable()
export class ChapterService {
  private readonly logger = new Logger(ChapterService.name);

  constructor(private readonly chapterRepository: ChapterRepository) {}

  /**
   * Create a new chapter
   * @param createChapterDto Chapter creation data
   * @returns The created chapter
   */
  async create(createChapterDto: CreateChapterDto): Promise<CourseChapter> {
    this.logger.log(
      `Creating chapter for course: ${createChapterDto.courseId}`,
    );
    return await this.chapterRepository.create(createChapterDto);
  }

  /**
   * Get all chapters with optional filtering
   * @param query Query parameters for filtering and pagination
   * @param onlyPublished Whether to return only chapters from published courses
   * @returns Paginated list of chapters
   */
  async findAll(
    query: ChapterQueryDto,
    onlyPublished: boolean,
  ): Promise<PaginatedResponse<CourseChapter>> {
    return await this.chapterRepository.findAll(query, onlyPublished);
  }

  /**
   * Find a chapter by its ID
   * @param id Chapter ID
   * @returns The chapter data
   */
  async findOne(id: string, onlyPublished: boolean): Promise<CourseChapter> {
    return await this.chapterRepository.findOne(id, onlyPublished);
  }

  /**
   * Update a chapter
   * @param id Chapter ID
   * @param updateChapterDto Updated chapter data
   * @returns The updated chapter
   */
  async update(
    id: string,
    updateChapterDto: UpdateChapterDto,
  ): Promise<CourseChapter> {
    this.logger.log(`Updating chapter: ${id}`);
    return await this.chapterRepository.update(id, updateChapterDto);
  }

  /**
   * Delete a chapter
   * @param id Chapter ID
   * @returns The deleted chapter
   */
  async remove(id: string): Promise<CourseChapter> {
    this.logger.log(`Removing chapter: ${id}`);
    return await this.chapterRepository.remove(id);
  }

  /**
   * Reorder  chapter to a new position
   * More efficient than reordering all chapters when only one needs to be moved
   * @param reorderChapterDto Data with chapter ID, course ID, and new display order
   * @returns Result containing updated chapters and count
   */
  async reorderChapter(
    reorderChapterDto: ReorderChapterDto,
  ): Promise<ReorderChaptersResult> {
    this.logger.log(
      `Reordering chapter ${reorderChapterDto.chapterId} to position ${reorderChapterDto.newDisplayOrder}`,
    );
    return await this.chapterRepository.reorderChapter(reorderChapterDto);
  }
}
