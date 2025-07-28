import { CurrentUser, Roles } from '@/core/decorators';
import { PaginatedResponse } from '@/core/types';
import { EnrollmentQueryDto } from '@/features/admin/enrollment/dto';
import { EnrollmentWithCourseDto } from '@/features/admin/enrollment/dto/enrollment-with-course.dto';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { EnrollmentStatus, UserRole } from '@prisma/client';
import { EnrollCourseDto } from './dto';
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

  /**
   * Enroll in a course - handles both free and paid courses
   * For free courses: immediate enrollment
   * For paid courses: initiates payment flow
   */
  @Post(':courseId/enroll')
  @Roles(
    UserRole.STUDENT,
    UserRole.ADMIN,
    UserRole.INSTRUCTOR,
    UserRole.SUPPORT,
  )
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Enroll in a course',
    description:
      'Enroll in a course. For free courses (price = 0), enrollment is immediate. For paid courses, initiates payment flow.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID to enroll in',
    example: 'clx1234567890',
  })
  @ApiBody({ type: EnrollCourseDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Enrollment successful or payment initiated',
    schema: {
      oneOf: [
        {
          type: 'object',
          properties: {
            type: { type: 'string', example: 'free_enrollment' },
            enrollment: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                status: { type: 'string', example: 'ACTIVE' },
                enrolledAt: { type: 'string', format: 'date-time' },
              },
            },
            course: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                title: { type: 'string' },
                slug: { type: 'string' },
                price: { type: 'number', example: 0 },
              },
            },
            message: {
              type: 'string',
              example: 'Successfully enrolled in free course',
            },
          },
        },
        {
          type: 'object',
          properties: {
            type: { type: 'string', example: 'paid_enrollment' },
            payment: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                amount: { type: 'string' },
                currency: { type: 'string' },
                status: { type: 'string', example: 'PENDING' },
              },
            },
            razorpay: {
              type: 'object',
              properties: {
                orderId: { type: 'string' },
                amount: { type: 'number' },
                currency: { type: 'string' },
              },
            },
            course: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                title: { type: 'string' },
                price: { type: 'string' },
              },
            },
            paymentId: { type: 'string' },
            message: {
              type: 'string',
              example: 'Payment initiated for course enrollment',
            },
          },
        },
      ],
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data or course not found',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'User already enrolled in this course',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found or not published',
  })
  async enrollInCourse(
    @Param('courseId') courseId: string,
    @Body() enrollData: EnrollCourseDto,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    return await this.enrollmentService.enrollInCourse(
      user.id,
      courseId,
      enrollData,
      user.role,
    );
  }
}
