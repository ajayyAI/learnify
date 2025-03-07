import { Injectable, Logger } from "@nestjs/common";
import { Course } from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import { CourseRepository } from "./course.repository";
import { CourseQueryDto, CreateCourseDto, UpdateCourseDto } from "./dto";

@Injectable()
export class CourseService {
  private readonly logger = new Logger(CourseService.name);

  constructor(private readonly courseRepository: CourseRepository) {}

  async create(
    createCourseDto: CreateCourseDto,
    creatorId: string,
  ): Promise<Course> {
    this.logger.log(`Creating course with title: ${createCourseDto.title}`);
    try {
      return await this.courseRepository.create(createCourseDto, creatorId);
    } catch (error) {
      this.logger.error(
        `Failed to create course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async findAll(query: CourseQueryDto): Promise<PaginatedResponse<Course>> {
    this.logger.debug(`Fetching courses with query: ${JSON.stringify(query)}`, {
      query,
    });
    try {
      return await this.courseRepository.findAll(query);
    } catch (error) {
      this.logger.error(`Failed to fetch courses: ${error.message}`, {
        error: error.stack,
        query,
      });
      throw error;
    }
  }

  async findById(id: string, includeRelations = false): Promise<Course> {
    this.logger.debug(`Fetching course by ID: ${id}`);
    try {
      return await this.courseRepository.findById(id, includeRelations);
    } catch (error) {
      this.logger.error(
        `Failed to fetch course by ID: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async findBySlug(slug: string, includeRelations = false): Promise<Course> {
    this.logger.debug(`Fetching course by slug: ${slug}`);
    try {
      return await this.courseRepository.findBySlug(slug, includeRelations);
    } catch (error) {
      this.logger.error(
        `Failed to fetch course by slug: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async update(id: string, updateCourseDto: UpdateCourseDto): Promise<Course> {
    this.logger.log(`Updating course with ID: ${id}`);
    try {
      return await this.courseRepository.update(id, updateCourseDto);
    } catch (error) {
      this.logger.error(
        `Failed to update course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async remove(id: string): Promise<Course> {
    this.logger.log(`Soft deleting course with ID: ${id}`);
    try {
      return await this.courseRepository.remove(id);
    } catch (error) {
      this.logger.error(
        `Failed to soft delete course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async hardDelete(id: string): Promise<Course> {
    this.logger.log(`Hard deleting course with ID: ${id}`);
    try {
      return await this.courseRepository.hardDelete(id);
    } catch (error) {
      this.logger.error(
        `Failed to hard delete course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async addInstructor(
    courseId: string,
    instructorId: string,
    isFeatured = false,
    canEdit = false,
  ): Promise<void> {
    this.logger.log(`Adding instructor ${instructorId} to course ${courseId}`);
    try {
      await this.courseRepository.addInstructor(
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

  async removeInstructor(
    courseId: string,
    instructorId: string,
  ): Promise<void> {
    this.logger.log(
      `Removing instructor ${instructorId} from course ${courseId}`,
    );
    try {
      await this.courseRepository.removeInstructor(courseId, instructorId);
    } catch (error) {
      this.logger.error(
        `Failed to remove instructor from course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async publishCourse(id: string): Promise<Course> {
    this.logger.log(`Publishing course with ID: ${id}`);
    try {
      return await this.courseRepository.publishCourse(id);
    } catch (error) {
      this.logger.error(
        `Failed to publish course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async unpublishCourse(id: string): Promise<Course> {
    this.logger.log(`Unpublishing course with ID: ${id}`);
    try {
      return await this.courseRepository.unpublishCourse(id);
    } catch (error) {
      this.logger.error(
        `Failed to unpublish course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async archiveCourse(id: string): Promise<Course> {
    this.logger.log(`Archiving course with ID: ${id}`);
    try {
      return await this.courseRepository.archiveCourse(id);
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
   *
   * @param id - The ID of the archived course to restore
   * @returns The restored course with DRAFT status
   */
  async unarchiveCourse(id: string): Promise<Course> {
    this.logger.log(`Unarchiving course with ID: ${id}`);
    try {
      return await this.courseRepository.unarchiveCourse(id);
    } catch (error) {
      this.logger.error(
        `Failed to unarchive course: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
