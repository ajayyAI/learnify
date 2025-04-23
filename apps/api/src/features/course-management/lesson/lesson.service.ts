import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { Lesson, LessonProgress, UserRole } from "@prisma/client";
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

  /**
   * Update progress for a specific lesson
   * @param lessonId Lesson ID
   * @param progressData Progress update data
   * @param userId Current user ID for authorization
   * @param userRole Current user role for authorization bypass (admins)
   * @returns The lesson progress update result
   */
  async updateProgress(
    lessonId: string,
    progressData: LessonProgressUpdateDto,
    userId: string,
    userRole: UserRole,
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

    // Verify enrollment belongs to the user (skip for admins)
    await this.verifyEnrollmentOwnership(
      progressData.enrollmentId,
      userId,
      userRole,
    );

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
   * @param userId Current user ID for authorization
   * @param userRole Current user role for authorization bypass (admins)
   * @returns The lesson progress update result
   */
  async markLessonCompleted(
    lessonId: string,
    enrollmentId: string,
    userId: string,
    userRole: UserRole,
  ): Promise<LessonProgressUpdateResult> {
    this.logger.log(
      `Marking lesson ${lessonId} as completed for enrollment ${enrollmentId}`,
    );

    // Verify enrollment belongs to the user (skip for admins)
    await this.verifyEnrollmentOwnership(enrollmentId, userId, userRole);

    return await this.lessonProgressRepository.markLessonCompleted(
      lessonId,
      enrollmentId,
    );
  }

  /**
   * Get progress for a specific lesson in an enrollment
   * @param lessonId Lesson ID
   * @param enrollmentId Enrollment ID
   * @param userId Current user ID for authorization
   * @param userRole Current user role for authorization bypass (admins)
   * @returns The lesson progress or null if not found
   */
  async getLessonProgress(
    lessonId: string,
    enrollmentId: string,
    userId: string,
    userRole: UserRole,
  ): Promise<LessonProgress | null> {
    // Verify enrollment belongs to the user (skip for admins)
    await this.verifyEnrollmentOwnership(enrollmentId, userId, userRole);

    return await this.lessonProgressRepository.getLessonProgress(
      lessonId,
      enrollmentId,
    );
  }

  /**
   * Get all progress records for an enrollment
   * @param enrollmentId Enrollment ID
   * @param userId Current user ID for authorization
   * @param userRole Current user role for authorization bypass (admins)
   * @returns Array of lesson progress records
   */
  async getAllProgressForEnrollment(
    enrollmentId: string,
    userId: string,
    userRole: UserRole,
  ): Promise<LessonProgress[]> {
    // Verify enrollment belongs to the user (skip for admins)
    await this.verifyEnrollmentOwnership(enrollmentId, userId, userRole);

    return await this.lessonProgressRepository.getAllProgressForEnrollment(
      enrollmentId,
    );
  }

  /**
   * Verify that an enrollment belongs to the specified user
   * @param enrollmentId Enrollment ID to verify
   * @param userId User ID to check against
   * @param userRole User role for admin bypass
   * @throws ForbiddenException if the enrollment doesn't belong to the user
   */
  private async verifyEnrollmentOwnership(
    enrollmentId: string,
    userId: string,
    userRole: UserRole,
  ): Promise<void> {
    // Admins can access any enrollment
    if (userRole === UserRole.ADMIN) {
      return;
    }

    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      select: { userId: true },
    });

    if (!enrollment) {
      throw new NotFoundException(
        `Enrollment with ID '${enrollmentId}' not found`,
      );
    }

    if (enrollment.userId !== userId) {
      throw new ForbiddenException(
        "User does not have access to this enrollment",
      );
    }
  }
}
