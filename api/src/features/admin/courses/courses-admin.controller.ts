import { AdminOnly } from '@/core/decorators';
import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CoursesService } from './courses-admin.service';

@ApiTags('Admin - Courses')
@AdminOnly()
@Controller({ path: 'courses', version: '1' })
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get all courses (Admin only)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Courses retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Administrator privileges required',
  })
  async getAllCourses() {
    return await this.coursesService.findAll();
  }

  // Example of a method that could be made public within admin context
  @Get('stats')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get course statistics (Admin only)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course statistics retrieved successfully',
  })
  async getCourseStats() {
    return await this.coursesService.getStats();
  }
}
