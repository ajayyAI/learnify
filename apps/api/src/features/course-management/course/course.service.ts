import { Injectable, Logger } from "@nestjs/common";
import { Course } from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import { CourseQueryDto, CreateCourseDto, UpdateCourseDto } from "./dto";
import { CourseInstructorService } from "./services/course-instructor.service";
import { CourseMutationService } from "./services/course-mutation.service";
import { CourseQueryService } from "./services/course-query.service";
import { CourseStatusService } from "./services/course-status.service";

@Injectable()
export class CourseService {
  private readonly logger = new Logger(CourseService.name);

  constructor(
    private readonly courseQueryService: CourseQueryService,
    private readonly courseMutationService: CourseMutationService,
    private readonly courseStatusService: CourseStatusService,
    private readonly courseInstructorService: CourseInstructorService,
  ) {}

  /**
   * Create a new course
   * @param createCourseDto - Course creation data
   * @param creatorId - ID of the creator
   * @returns Created course
   */
  async create(
    createCourseDto: CreateCourseDto,
    creatorId: string,
  ): Promise<Course> {
    this.logger.log(`Creating course with title: ${createCourseDto.title}`);
    try {
      return await this.courseMutationService.create(
        createCourseDto,
        creatorId,
      );
    } catch (error) {
      this.logger.error(
        `Failed to create course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Find all courses with pagination
   * @param query - Query parameters
   * @returns Paginated course response
   */
  async findAll(query: CourseQueryDto): Promise<PaginatedResponse<Course>> {
    this.logger.debug(`Fetching courses with query: ${JSON.stringify(query)}`, {
      query,
    });
    try {
      return await this.courseQueryService.findAll(query);
    } catch (error) {
      this.logger.error(`Failed to fetch courses: ${error.message}`, {
        error: error.stack,
        query,
      });
      throw error;
    }
  }

  /**
   * Find course by ID
   * @param id - Course ID
   * @param includeRelations - Whether to include related data
   * @returns Course object
   */
  async findById(id: string, includeRelations = false): Promise<Course> {
    this.logger.debug(`Fetching course by ID: ${id}`);
    try {
      return await this.courseQueryService.findById(id, includeRelations);
    } catch (error) {
      this.logger.error(
        `Failed to fetch course by ID: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Find course by slug
   * @param slug - Course slug
   * @param includeRelations - Whether to include related data
   * @returns Course object
   */
  async findBySlug(slug: string, includeRelations = false): Promise<Course> {
    this.logger.debug(`Fetching course by slug: ${slug}`);
    try {
      return await this.courseQueryService.findBySlug(slug, includeRelations);
    } catch (error) {
      this.logger.error(
        `Failed to fetch course by slug: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Update an existing course
   * @param id - Course ID
   * @param updateCourseDto - Update data
   * @returns Updated course
   */
  async update(id: string, updateCourseDto: UpdateCourseDto): Promise<Course> {
    this.logger.log(`Updating course with ID: ${id}`);
    try {
      return await this.courseMutationService.update(id, updateCourseDto);
    } catch (error) {
      this.logger.error(
        `Failed to update course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Soft delete a course
   * @param id - Course ID
   * @returns Deleted course
   */
  async remove(id: string): Promise<Course> {
    this.logger.log(`Soft deleting course with ID: ${id}`);
    try {
      return await this.courseMutationService.remove(id);
    } catch (error) {
      this.logger.error(
        `Failed to soft delete course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Hard delete a course
   * @param id - Course ID
   * @returns Deleted course
   */
  async hardDelete(id: string): Promise<Course> {
    this.logger.log(`Hard deleting course with ID: ${id}`);
    try {
      return await this.courseMutationService.hardDelete(id);
    } catch (error) {
      this.logger.error(
        `Failed to hard delete course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Add an instructor to a course
   * @param courseId - Course ID
   * @param instructorId - Instructor user ID
   * @param isFeatured - Whether instructor is featured
   * @param canEdit - Whether instructor can edit course
   */
  async addInstructor(
    courseId: string,
    instructorId: string,
    isFeatured = false,
    canEdit = false,
  ): Promise<void> {
    this.logger.log(`Adding instructor ${instructorId} to course ${courseId}`);
    try {
      await this.courseInstructorService.addInstructor(
        courseId,
        instructorId,
        isFeatured,
        canEdit,
      );
    } catch (error) {
      this.logger.error(
        `Failed to add instructor to course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Remove an instructor from a course
   * @param courseId - Course ID
   * @param instructorId - Instructor user ID
   */
  async removeInstructor(
    courseId: string,
    instructorId: string,
  ): Promise<void> {
    this.logger.log(
      `Removing instructor ${instructorId} from course ${courseId}`,
    );
    try {
      await this.courseInstructorService.removeInstructor(
        courseId,
        instructorId,
      );
    } catch (error) {
      this.logger.error(
        `Failed to remove instructor from course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Publish a course
   * @param id - Course ID
   * @returns Published course
   */
  async publishCourse(id: string): Promise<Course> {
    this.logger.log(`Publishing course with ID: ${id}`);
    try {
      return await this.courseStatusService.publishCourse(id);
    } catch (error) {
      this.logger.error(
        `Failed to publish course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Unpublish a course (set to DRAFT)
   * @param id - Course ID
   * @returns Unpublished course
   */
  async unpublishCourse(id: string): Promise<Course> {
    this.logger.log(`Unpublishing course with ID: ${id}`);
    try {
      return await this.courseStatusService.unpublishCourse(id);
    } catch (error) {
      this.logger.error(
        `Failed to unpublish course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Archive a course
   * @param id - Course ID
   * @returns Archived course
   */
  async archiveCourse(id: string): Promise<Course> {
    this.logger.log(`Archiving course with ID: ${id}`);
    try {
      return await this.courseStatusService.archiveCourse(id);
    } catch (error) {
      this.logger.error(
        `Failed to archive course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Restores an archived course to draft status
   * @param id - The ID of the archived course to restore
   * @returns The restored course with DRAFT status
   */
  async unarchiveCourse(id: string): Promise<Course> {
    this.logger.log(`Unarchiving course with ID: ${id}`);
    try {
      return await this.courseStatusService.unarchiveCourse(id);
    } catch (error) {
      this.logger.error(
        `Failed to unarchive course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
