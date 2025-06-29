import { CurrentUser, Roles } from '@/core/decorators';
import { PaginatedResponse } from '@/core/types';
import { EnrollmentQueryDto } from '@/features/admin/enrollment/dto';
import { EnrollmentWithCourseDto } from '@/features/admin/enrollment/dto/enrollment-with-course.dto';
import { Controller, Get, HttpCode, HttpStatus, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { EnrollmentStatus, UserRole } from '@prisma/client';
import { EnrollmentService } from './enrollment.service';

/**
 * Controller for handling enrollment-related requests
 */
@ApiTags('enrollments')
@Controller({
  path: 'enrollments',
  version: '1',
})
export class EnrollmentController {
  constructor(private readonly enrollmentService: EnrollmentService) {}

  /**
   * Get current user's enrollments with course details
   * Optimized endpoint that uses the current user from the session
   */
  @Get('my-enrollments')
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get current user's enrollments with course details",
    description:
      "Returns a paginated list of the current user's enrollments with course details",
  })
  @ApiQuery({
    name: 'skip',
    required: false,
    type: Number,
    description: 'Number of items to skip for pagination',
    example: 0,
  })
  @ApiQuery({
    name: 'take',
    required: false,
    type: Number,
    description: 'Number of items to take for pagination',
    example: 10,
  })
  @ApiQuery({
    name: 'orderByField',
    required: false,
    enum: ['enrolledAt', 'lastAccessedAt', 'progressPercentage', 'updatedAt'],
    description: 'Field to order enrollments by',
    example: 'lastAccessedAt',
  })
  @ApiQuery({
    name: 'orderByDirection',
    required: false,
    enum: ['asc', 'desc'],
    description: 'Direction of ordering',
    example: 'desc',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: EnrollmentStatus,
    description: 'Filter by enrollment status',
    example: 'ACTIVE',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "List of current user's enrollments with course details",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized',
  })
  async findMyEnrollmentsWithCourseDetails(
    @Query() query: EnrollmentQueryDto,
    @CurrentUser() user: { id: string; role: UserRole },
  ): Promise<PaginatedResponse<EnrollmentWithCourseDto>> {
    return await this.enrollmentService.findUserEnrollmentsWithCourseDetails(
      user.id,
      query,
    );
  }
}
