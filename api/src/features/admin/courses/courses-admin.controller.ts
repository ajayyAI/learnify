import { AdminOnly } from '@/core/decorators';
import {
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  UsePipes,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ZodValidationPipe } from 'nestjs-zod';
import { CourseDataService } from './services/course-data.service';

// Standard API response wrapper
const wrapResponse = <T>(data: T, message?: string) => ({
  success: true,
  data,
  message,
  timestamp: new Date().toISOString(),
});

@ApiTags('Admin - Courses')
@AdminOnly()
@Controller({ path: 'admin/courses', version: '1' })
@UsePipes(ZodValidationPipe)
export class CoursesController {
  constructor(private readonly courseDataService: CourseDataService) {}

  @Get(':courseId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get course by ID (Admin only)',
    description:
      'Retrieve detailed course information including curriculum, instructors, and statistics',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The CUID of the course to retrieve',
    type: 'string',
    format: 'cuid',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course retrieved successfully',
    type: Object, // CourseResponseDto would go here
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Administrator privileges required',
  })
  async getCourseById(@Param('courseId') courseId: string) {
    try {
      const course = await this.courseDataService.findCourseById(courseId);
      return wrapResponse(course, 'Course retrieved successfully');
    } catch (error) {
      if (error.message === 'Course not found') {
        throw new NotFoundException('Course not found');
      }
      throw new BadRequestException('Failed to retrieve course');
    }
  }
}
