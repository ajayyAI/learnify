import { CourseAccessStatus, PaginatedResponse } from '@/core/types';
import { Injectable, Logger } from '@nestjs/common';
import { Course } from '@prisma/client';
import { CourseQueryDto } from './dto';

import { CourseQueryService } from './services/course-query.service';
import { CourseStatusService } from './services/course-status.service';

@Injectable()
export class CourseService {
  private readonly logger = new Logger(CourseService.name);

  constructor(
    private readonly courseQueryService: CourseQueryService,
    private readonly courseStatusService: CourseStatusService,
  ) {}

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
   * Find course by slug
   * @param slug - Course slug
   * @param includeRelations - Whether to include related data
   * @returns Course object
   */
  async findBySlug(slug: string, includeRelations = false) {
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

  async courseEnrollmentStatus(
    courseId: string,
    userId: string,
  ): Promise<CourseAccessStatus> {
    return await this.courseStatusService.courseEnrollmentStatus(
      courseId,
      userId,
    );
  }
}
