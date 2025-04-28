import { Injectable, Logger } from "@nestjs/common";
import { Enrollment } from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import {
  CreateEnrollmentDto,
  EnrollmentQueryDto,
  UpdateEnrollmentDto,
} from "./dto";
import { EnrollmentWithCourseDto } from "./dto/enrollment-with-course.dto";
import { EnrollmentRepository, EnrollmentStatusRepository } from "./repository";

/**
 * Service for managing course enrollments
 */
@Injectable()
export class EnrollmentService {
  private readonly logger = new Logger(EnrollmentService.name);

  constructor(
    private readonly enrollmentRepository: EnrollmentRepository,
    private readonly enrollmentStatusRepository: EnrollmentStatusRepository,
  ) {}

  /**
   * Create a new enrollment
   * @param createEnrollmentDto The enrollment data
   * @returns The created enrollment
   */
  async create(createEnrollmentDto: CreateEnrollmentDto): Promise<Enrollment> {
    this.logger.log(
      `Creating enrollment for user '${createEnrollmentDto.userId}' in course '${createEnrollmentDto.courseId}'`,
    );
    return await this.enrollmentRepository.create(createEnrollmentDto);
  }

  /**
   * Get all enrollments with optional filtering
   * @param query Query parameters for filtering and pagination
   * @returns Paginated list of enrollments
   */
  async findAll(
    query: EnrollmentQueryDto,
  ): Promise<PaginatedResponse<Enrollment>> {
    this.logger.log(
      `Retrieving enrollments with filters: ${JSON.stringify(query)}`,
    );
    return await this.enrollmentRepository.findAll(query);
  }

  /**
   * Find enrollment by ID
   * @param id Enrollment ID
   * @param includeCertificate Whether to include certificate data
   * @returns The enrollment data
   */
  async findOne(id: string, includeCertificate = false): Promise<Enrollment> {
    this.logger.log(`Retrieving enrollment with ID '${id}'`);
    return await this.enrollmentRepository.findOne(id, includeCertificate);
  }

  /**
   * Find enrollment by user ID and course ID
   * @param userId User ID
   * @param courseId Course ID
   * @param includeCertificate Whether to include certificate data
   * @returns The enrollment data
   */
  async findByUserAndCourse(
    userId: string,
    courseId: string,
    includeCertificate = false,
  ): Promise<Enrollment> {
    this.logger.log(
      `Retrieving enrollment for user '${userId}' in course '${courseId}'`,
    );
    return await this.enrollmentRepository.findByUserAndCourse(
      userId,
      courseId,
      includeCertificate,
    );
  }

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

  /**
   * Update an enrollment
   * @param id Enrollment ID
   * @param updateEnrollmentDto Updated enrollment data
   * @returns The updated enrollment
   */
  async update(
    id: string,
    updateEnrollmentDto: UpdateEnrollmentDto,
  ): Promise<Enrollment> {
    this.logger.log(`Updating enrollment with ID '${id}'`);
    return await this.enrollmentRepository.update(id, updateEnrollmentDto);
  }

  /**
   * Update enrollment status
   * @param id Enrollment ID
   * @param status New status
   * @returns The updated enrollment
   */
  async updateStatus(id: string, status: string): Promise<Enrollment> {
    this.logger.log(
      `Updating status to '${status}' for enrollment with ID '${id}'`,
    );
    return await this.enrollmentStatusRepository.updateStatus(id, status);
  }

  /**
   * Delete an enrollment
   * @param id Enrollment ID
   * @returns The deleted enrollment
   */
  async remove(id: string): Promise<Enrollment> {
    this.logger.log(`Removing enrollment with ID '${id}'`);
    return await this.enrollmentRepository.remove(id);
  }
}
