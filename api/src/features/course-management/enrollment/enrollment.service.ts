import { PaginatedResponse } from '@/core/types';
import { EnrollmentQueryDto } from '@/features/admin/enrollment/dto';
import { EnrollmentWithCourseDto } from '@/features/admin/enrollment/dto/enrollment-with-course.dto';
import { EnrollmentRepository } from '@/features/admin/enrollment/repository/enrollment.repository';
import { Injectable, Logger } from '@nestjs/common';

/**
 * Service for managing course enrollments
 */
@Injectable()
export class EnrollmentService {
  private readonly logger = new Logger(EnrollmentService.name);

  constructor(private readonly enrollmentRepository: EnrollmentRepository) {}

  /**
   * Find user enrollments with course details in a single optimized query
   * @param userId User ID
   * @param query Query parameters for filtering and pagination
   * @returns Paginated list of enrollments with course details
   */
  async findUserEnrollmentsWithCourseDetails(
    userId: string,
    query: EnrollmentQueryDto,
  ): Promise<PaginatedResponse<EnrollmentWithCourseDto>> {
    this.logger.log(
      `Retrieving enrollments with course details for user '${userId}' with filters: ${JSON.stringify(query)}`,
    );
    return await this.enrollmentRepository.findUserEnrollmentsWithCourseDetails(
      userId,
      query,
    );
  }
}
