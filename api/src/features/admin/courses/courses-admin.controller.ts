import { AdminOnly } from '@/core/decorators';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Patch,
  UsePipes,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ZodValidationPipe } from 'nestjs-zod';
import { CourseInfoUpdateDto, CoursePricingUpdateDto } from './dto';
import { CourseDataService } from './services/course-data.service';
import { CourseUpdateService } from './services/course-update.service';

@ApiTags('Admin - Courses')
@AdminOnly()
@Controller({ path: 'admin/courses', version: '1' })
@UsePipes(ZodValidationPipe)
export class CoursesController {
  constructor(
    private readonly courseDataService: CourseDataService,
    private readonly courseUpdateService: CourseUpdateService,
  ) {}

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
      return await this.courseDataService.findCourseById(courseId);
    } catch (error) {
      if (error.message === 'Course not found') {
        throw new NotFoundException('Course not found');
      }
      throw new BadRequestException('Failed to retrieve course');
    }
  }

  @Patch(':courseId/info')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update course basic information (Admin only)',
    description:
      'Update course title, description, category, and other basic information',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The CUID of the course to update',
    type: 'string',
    format: 'cuid',
  })
  @ApiBody({
    type: CourseInfoUpdateDto,
    description: 'Course information to update',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course information updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data or validation errors',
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
  async updateCourseInfo(
    @Param('courseId') courseId: string,
    @Body() updateDto: CourseInfoUpdateDto,
  ) {
    try {
      return await this.courseUpdateService.updateCourseInfo(
        courseId,
        updateDto,
      );
    } catch (error) {
      if (error.message === 'Course not found') {
        throw new NotFoundException('Course not found');
      }
      if (
        error.message.includes('already exists') ||
        error.message.includes('not found')
      ) {
        throw new BadRequestException(error.message);
      }
      throw new BadRequestException('Failed to update course information');
    }
  }

  @Patch(':courseId/pricing')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update course pricing (Admin only)',
    description: 'Update course price, sale price, and sale end date',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The CUID of the course to update',
    type: 'string',
    format: 'cuid',
  })
  @ApiBody({
    type: CoursePricingUpdateDto,
    description: 'Course pricing information to update',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course pricing updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid pricing data or validation errors',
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
  async updateCoursePricing(
    @Param('courseId') courseId: string,
    @Body() updateDto: CoursePricingUpdateDto,
  ) {
    try {
      return await this.courseUpdateService.updateCoursePricing(
        courseId,
        updateDto,
      );
    } catch (error) {
      if (error.message === 'Course not found') {
        throw new NotFoundException('Course not found');
      }
      throw new BadRequestException('Failed to update course pricing');
    }
  }
}
