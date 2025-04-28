import { AppConfigService } from "@/core/config/config.service";
import { BaseRepository } from "@/core/repositories/base.repository";
import { getThumbnailUrl } from "@/infrastructure/assets/asset-url.utils";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  Enrollment,
  EnrollmentStatus,
  Prisma,
  PublishStatus,
} from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import {
  CreateEnrollmentDto,
  EnrollmentQueryDto,
  UpdateEnrollmentDto,
} from "../dto";
import { EnrollmentWithCourseDto } from "../dto/enrollment-with-course.dto";

/**
 * Repository for managing course enrollments
 */
@Injectable()
export class EnrollmentRepository extends BaseRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: AppConfigService,
  ) {
    super("EnrollmentRepository");
  }

  /**
   * Create a new enrollment for a user in a course
   * @param data The enrollment data
   * @returns The created enrollment
   * @throws NotFoundException if the course or user is not found
   * @throws BadRequestException if the user is already enrolled in the course
   */
  async create(data: CreateEnrollmentDto): Promise<Enrollment> {
    // Verify the course exists
    const course = await this.prisma.course.findUnique({
      where: { id: data.courseId },
    });

    if (!course) {
      throw new NotFoundException(
        `Course with ID '${data.courseId}' not found`,
      );
    }

    if (course.status !== PublishStatus.PUBLISHED) {
      throw new BadRequestException(
        `Course with ID '${data.courseId}' not found`,
      );
    }

    // Verify the user exists
    const user = await this.prisma.user.findUnique({
      where: { id: data.userId },
    });

    if (!user) {
      throw new NotFoundException(`User with ID '${data.userId}' not found`);
    }

    if (!(user.isActive && user.emailVerified)) {
      throw new BadRequestException(
        `User with ID '${data.userId}' is not active or email is not verified`,
      );
    }

    // Check if user is already enrolled in this course
    const existingEnrollment = await this.prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId: data.userId,
          courseId: data.courseId,
        },
      },
    });

    if (existingEnrollment) {
      throw new BadRequestException(
        `User is already enrolled in course with ID '${data.courseId}'`,
      );
    }

    // Create the enrollment
    return this.prisma.enrollment.create({
      data: {
        userId: data.userId,
        courseId: data.courseId,
        status: data.status || EnrollmentStatus.ACTIVE,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        progressPercentage: data.progressPercentage || 0,
      },
    });
  }

  /**
   * Get paginated list of enrollments with optional filtering
   * @param params Query parameters for filtering and pagination
   * @returns Paginated list of enrollments
   */
  async findAll(
    params: EnrollmentQueryDto,
  ): Promise<PaginatedResponse<Enrollment>> {
    const {
      skip,
      take,
      orderByField,
      orderByDirection,
      userId,
      courseId,
      status,
      includeCertificate,
      activeOnly,
      completedAfter,
      enrolledAfter,
      enrolledBefore,
    } = params;

    // Build the where clause based on filters
    const where: Prisma.EnrollmentWhereInput = {};

    if (userId) {
      where.userId = userId;
    }

    if (courseId) {
      where.courseId = courseId;
    }

    if (status) {
      where.status = status;
    }

    if (activeOnly) {
      where.status = EnrollmentStatus.ACTIVE;
    }

    if (completedAfter) {
      where.completedAt = {
        gte: new Date(completedAfter),
      };
    }

    if (enrolledAfter) {
      where.enrolledAt = {
        gte: new Date(enrolledAfter),
      };
    }

    if (enrolledBefore) {
      where.enrolledAt = {
        lte: new Date(enrolledBefore),
      };
    }

    // Count total matching enrollments
    const total = await this.prisma.enrollment.count({ where });

    // Define select object for included relations
    const include: Prisma.EnrollmentInclude = {};

    if (includeCertificate) {
      include.certificate = {
        select: {
          id: true,
          issuedAt: true,
        },
      };
    }

    // Execute query
    const items = await this.prisma.enrollment.findMany({
      where,
      skip,
      take,
      orderBy: { [orderByField]: orderByDirection },
      include: Object.keys(include).length > 0 ? include : undefined,
    });

    return this.createPaginatedResult(items, total, { skip, take });
  }

  /**
   * Find an enrollment by its ID
   * @param id Enrollment ID
   * @param includeCertificate Whether to include certificate data
   * @returns The enrollment data
   * @throws NotFoundException if the enrollment is not found
   */
  async findOne(id: string, includeCertificate = false): Promise<Enrollment> {
    const include: Prisma.EnrollmentInclude = {};

    if (includeCertificate) {
      include.certificate = true;
    }

    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
      include,
    });

    if (!enrollment) {
      throw new NotFoundException(`Enrollment with ID '${id}' not found`);
    }

    return enrollment;
  }

  /**
   * Find enrollment by user ID and course ID
   * @param userId User ID
   * @param courseId Course ID
   * @param includeCertificate Whether to include certificate data
   * @returns The enrollment data
   * @throws NotFoundException if the enrollment is not found
   */
  async findByUserAndCourse(
    userId: string,
    courseId: string,
    includeCertificate = false,
  ): Promise<Enrollment> {
    const include: Prisma.EnrollmentInclude = {};

    if (includeCertificate) {
      include.certificate = true;
    }

    const enrollment = await this.prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
      include,
    });

    if (!enrollment) {
      throw new NotFoundException(
        `Enrollment for user '${userId}' in course '${courseId}' not found`,
      );
    }

    return enrollment;
  }

  /**
   * Update an enrollment
   * @param id Enrollment ID
   * @param data Updated enrollment data
   * @returns The updated enrollment
   * @throws NotFoundException if the enrollment is not found
   */
  async update(id: string, data: UpdateEnrollmentDto): Promise<Enrollment> {
    // Check if enrollment exists
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
    });

    if (!enrollment) {
      throw new NotFoundException(`Enrollment with ID '${id}' not found`);
    }

    // Prepare data for update
    const updateData: Prisma.EnrollmentUpdateInput = {};

    if (data.status !== undefined) {
      updateData.status = data.status;
    }

    if (data.progressPercentage !== undefined) {
      updateData.progressPercentage = data.progressPercentage;
    }

    if (data.lastLessonId !== undefined) {
      updateData.lastLessonId = data.lastLessonId;
    }

    if (data.expiresAt !== undefined) {
      updateData.expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;
    }

    // Add completedAt when status is changed to COMPLETED
    if (
      data.status === EnrollmentStatus.COMPLETED &&
      enrollment.status !== EnrollmentStatus.COMPLETED
    ) {
      updateData.completedAt = new Date();
    }

    // Remove completedAt when status is changed from COMPLETED to something else
    if (
      data.status !== undefined &&
      data.status !== EnrollmentStatus.COMPLETED &&
      enrollment.status === EnrollmentStatus.COMPLETED
    ) {
      updateData.completedAt = null;
    }

    // Update lastAccessedAt on any update
    updateData.lastAccessedAt = new Date();

    return this.prisma.enrollment.update({
      where: { id },
      data: updateData,
    });
  }

  /**
   * Delete an enrollment
   * @param id Enrollment ID
   * @returns The deleted enrollment
   * @throws NotFoundException if the enrollment is not found
   */
  async remove(id: string): Promise<Enrollment> {
    // Check if enrollment exists
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
    });

    if (!enrollment) {
      throw new NotFoundException(`Enrollment with ID '${id}' not found`);
    }

    // Delete the enrollment
    return this.prisma.enrollment.delete({
      where: { id },
    });
  }

  /**
   * Find user enrollments with course details
   * Optimized method that includes only essential course data for the enrolled courses UI
   *
   * @param userId User ID
   * @param params Query parameters for filtering and pagination
   * @returns Paginated list of enrollments with course details
   */
  async findUserEnrollmentsWithCourseDetails(
    userId: string,
    params: EnrollmentQueryDto,
  ): Promise<PaginatedResponse<EnrollmentWithCourseDto>> {
    const {
      skip = 0,
      take = 10,
      orderByField = "lastAccessedAt",
      orderByDirection = "desc",
      status,
    } = params;

    // Build the where clause with only essential filters
    const where: Prisma.EnrollmentWhereInput = {
      userId,
    };

    if (status) {
      where.status = status;
    }

    // Count total matching enrollments
    const total = await this.prisma.enrollment.count({ where });

    // Execute query with course data included
    const items = await this.prisma.enrollment.findMany({
      where,
      skip,
      take,
      orderBy: { [orderByField]: orderByDirection },
      include: {
        course: {
          include: {
            thumbnail: true,
          },
        },
      },
    });

    // Transform the data to match the DTO structure
    const transformedItems = items.map((item) => {
      const { course, ...enrollment } = item;

      // Generate the thumbnail URL using the utility function
      const thumbnailUrl = getThumbnailUrl(
        course.thumbnail,
        this.configService,
      );

      // Create a new course object with the required fields and thumbnailUrl
      return {
        ...enrollment,
        course: {
          id: course.id,
          title: course.title,
          subtitle: course.subtitle,
          slug: course.slug,
          status: course.status,
          level: course.level,
          thumbnailUrl,
          durationSeconds: course.durationSeconds,
          lessonCount: course.lessonCount,
          averageRating: course.averageRating,
          reviewCount: course.reviewCount,
        },
      } as EnrollmentWithCourseDto;
    });

    return this.createPaginatedResult(transformedItems, total, { skip, take });
  }
}
