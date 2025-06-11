import { Injectable, Logger } from '@nestjs/common';
import {
  CourseDetails,
  CourseMetadata,
  CourseStructure,
  LessonDetails,
  UpdateLessonProgressRequest,
  UserProgress,
} from './interfaces/watching.interface';
import {
  CourseMetadataService,
  CourseStructureService,
  LessonDetailsService,
  ProgressTrackingService,
} from './services';

/**
 * Facade service that coordinates all course watching functionality
 * This service delegates to specialized services for different aspects of course watching
 */
@Injectable()
export class WatchCourseService {
  private readonly logger = new Logger(WatchCourseService.name);

  constructor(
    private readonly courseMetadataService: CourseMetadataService,
    private readonly courseStructureService: CourseStructureService,
    private readonly lessonDetailsService: LessonDetailsService,
    private readonly progressTrackingService: ProgressTrackingService,
  ) {}

  /**
   * Get the last accessed lesson ID for a course
   * @param slug - Course slug
   * @param userId - Optional user ID. If not provided, will return the first lesson
   * @returns The last accessed lesson ID or the first lesson ID if no progress exists
   */
  async getLastAccessedLessonId(
    slug: string,
    userId?: string,
  ): Promise<{ lessonId: string; isFirstLesson: boolean }> {
    this.logger.debug(
      `Getting last accessed lesson for course slug: ${slug}, userId: ${userId || 'unauthenticated'}`,
    );
    return await this.progressTrackingService.getLastAccessedLessonId(
      slug,
      userId,
    );
  }

  /**
   * Get course metadata - lightweight course information
   * @param slug - Course slug
   * @param userId - User ID (optional)
   * @returns Basic course information
   */
  async getCourseMetadata(
    slug: string,
    userId?: string,
  ): Promise<CourseMetadata> {
    this.logger.debug(
      `Getting course metadata for slug: ${slug}, userId: ${userId || 'none'}`,
    );
    return await this.courseMetadataService.getCourseMetadata(slug, userId);
  }

  /**
   * Get detailed course information
   * @param slug - Course slug
   * @param userId - User ID (optional)
   * @returns Comprehensive course information
   */
  async getCourseDetails(
    slug: string,
    userId?: string,
  ): Promise<CourseDetails> {
    this.logger.debug(
      `Getting course details for slug: ${slug}, userId: ${userId || 'none'}`,
    );
    return await this.courseMetadataService.getCourseDetails(slug, userId);
  }

  /**
   * Get course structure (chapters and lessons)
   * @param slug - Course slug
   * @param userId - User ID (optional)
   * @returns Course structure with chapters and lesson summaries
   */
  async getCourseStructure(
    slug: string,
    userId?: string,
  ): Promise<CourseStructure> {
    this.logger.debug(
      `Getting course structure for slug: ${slug}, userId: ${userId || 'none'}`,
    );
    return await this.courseStructureService.getCourseStructure(slug, userId);
  }

  /**
   * Get lesson details
   * @param lessonId - Lesson ID
   * @param userId - User ID (optional)
   * @returns Comprehensive lesson information
   */
  async getLessonDetails(
    lessonId: string,
    userId?: string,
  ): Promise<LessonDetails> {
    this.logger.debug(
      `Getting lesson details for lessonId: ${lessonId}, userId: ${userId || 'none'}`,
    );
    return await this.lessonDetailsService.getLessonDetails(lessonId, userId);
  }

  /**
   * Get user progress for a course
   * @param slug - Course slug
   * @param userId - User ID
   * @returns User progress information
   */
  async getUserProgress(
    slug: string,
    userId: string,
  ): Promise<UserProgress | null> {
    this.logger.debug(
      `Getting user progress for slug: ${slug}, userId: ${userId}`,
    );
    return await this.progressTrackingService.getUserProgress(slug, userId);
  }

  /**
   * Update lesson progress
   * @param lessonId - Lesson ID
   * @param userId - User ID
   * @param data - Progress update data
   * @returns Updated progress information
   */
  async updateLessonProgress(
    lessonId: string,
    userId: string,
    data: UpdateLessonProgressRequest,
  ) {
    this.logger.debug(
      `Updating lesson progress for lessonId: ${lessonId}, userId: ${userId}`,
    );
    return await this.progressTrackingService.upsertProgress(
      userId,
      lessonId,
      data,
    );
  }
}
