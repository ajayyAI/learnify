import { AdminOnly, CurrentUser } from '@/core/decorators';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Patch,
  Post,
  UsePipes,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { ZodValidationPipe } from 'nestjs-zod';
import {
  CourseInfoUpdateDto,
  CoursePricingUpdateDto,
  CreateCourseDto,
  CurriculumUpdateDto,
  LessonDocumentContentBatchUpdateDto,
} from './dto';
import { CourseDataService } from './services/course-data.service';
import { CourseManagementService } from './services/course-management.service';
import { CoursePublishingService } from './services/course-publishing.service';
import { CourseUpdateService } from './services/course-update.service';
import { CurriculumUpdateService } from './services/curriculum-update.service';
import { LessonContentManagementService } from './services/lesson-content-management.service';
import { LessonContentUpdateService } from './services/lesson-content-update.service';
import { LessonPublishingService } from './services/lesson-publishing.service';

@ApiTags('Admin - Courses')
@AdminOnly()
@Controller({ path: 'admin/courses', version: '1' })
@UsePipes(ZodValidationPipe)
export class CoursesController {
  constructor(
    private readonly courseDataService: CourseDataService,
    private readonly courseManagementService: CourseManagementService,
    private readonly coursePublishingService: CoursePublishingService,
    private readonly courseUpdateService: CourseUpdateService,
    private readonly curriculumUpdateService: CurriculumUpdateService,
    private readonly lessonPublishingService: LessonPublishingService,
    private readonly lessonContentUpdateService: LessonContentUpdateService,
    private readonly lessonContentManagementService: LessonContentManagementService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new course (Admin only)' })
  @ApiBody({ type: CreateCourseDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Course created successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Administrator privileges required',
  })
  async create(
    @Body() createCourseDto: CreateCourseDto,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    try {
      return await this.courseManagementService.create(
        createCourseDto,
        user.id,
      );
    } catch (error) {
      if (error.message.includes('not found')) {
        throw new NotFoundException(error.message);
      }
      throw new BadRequestException('Failed to create course');
    }
  }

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

  @Patch(':courseId/curriculum')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update course curriculum structure (Admin only)',
    description:
      'Update chapters and lessons structure with special handling for published courses',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The CUID of the course to update',
    type: 'string',
    format: 'cuid',
  })
  @ApiBody({
    type: CurriculumUpdateDto,
    description: 'Course curriculum structure to update',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course curriculum updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid curriculum data or validation errors',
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
  async updateCourseCurriculum(
    @Param('courseId') courseId: string,
    @Body() updateDto: CurriculumUpdateDto,
  ) {
    try {
      return await this.curriculumUpdateService.updateCourseCurriculum(
        courseId,
        updateDto,
      );
    } catch (error) {
      if (error.message === 'Course not found') {
        throw new NotFoundException('Course not found');
      }
      if (
        error.message.includes('Cannot delete') ||
        error.message.includes('Cannot reorder') ||
        error.message.includes('Too many changes')
      ) {
        throw new BadRequestException(error.message);
      }
      throw new BadRequestException('Failed to update course curriculum');
    }
  }

  @Patch(':courseId/lessons/:lessonId/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Publish a lesson (Admin only)',
    description:
      'Publish a lesson by setting it to published status. Validates that the lesson has content and is ready for students.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The CUID of the course',
    type: 'string',
    format: 'cuid',
  })
  @ApiParam({
    name: 'lessonId',
    description: 'The CUID of the lesson to publish',
    type: 'string',
    format: 'cuid',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lesson published successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Lesson is not ready for publishing',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Lesson not found',
  })
  async publishLesson(@Param('lessonId') lessonId: string) {
    try {
      return await this.lessonPublishingService.publishLesson(lessonId);
    } catch (error) {
      if (error.message === 'Lesson not found') {
        throw new NotFoundException('Lesson not found');
      }
      if (error.message.includes('not ready for publishing')) {
        throw new BadRequestException(error.message);
      }
      throw new BadRequestException('Failed to publish lesson');
    }
  }

  @Patch(':courseId/lessons/:lessonId/unpublish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Unpublish a lesson (set to draft) (Admin only)',
    description:
      'Unpublish a lesson by setting it to draft status. Cannot unpublish lessons with student completions.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The CUID of the course',
    type: 'string',
    format: 'cuid',
  })
  @ApiParam({
    name: 'lessonId',
    description: 'The CUID of the lesson to unpublish',
    type: 'string',
    format: 'cuid',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lesson unpublished successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Lesson cannot be unpublished (has student completions)',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Lesson not found',
  })
  async unpublishLesson(@Param('lessonId') lessonId: string) {
    try {
      return await this.lessonPublishingService.unpublishLesson(lessonId);
    } catch (error) {
      if (error.message === 'Lesson not found') {
        throw new NotFoundException('Lesson not found');
      }
      if (error.message.includes('Cannot unpublish lesson')) {
        throw new BadRequestException(error.message);
      }
      throw new BadRequestException('Failed to unpublish lesson');
    }
  }

  @Patch(':courseId/lessons/content')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Batch update lesson document content (Admin only)',
    description:
      'Save rich-text bodies for multiple DOCUMENT lessons in one call',
  })
  @ApiParam({ name: 'courseId', description: 'Course ID', type: 'string' })
  @ApiBody({ type: LessonDocumentContentBatchUpdateDto })
  @ApiResponse({ status: HttpStatus.OK, description: 'Content saved' })
  async updateLessonContentBatch(
    @Param('courseId') courseId: string,
    @Body() dto: LessonDocumentContentBatchUpdateDto,
  ) {
    return await this.lessonContentUpdateService.updateMultipleLessonDocumentContents(
      courseId,
      { lessons: dto.lessons },
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft delete a course (Admin only)' })
  @ApiParam({ name: 'id', description: 'Course ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course deleted successfully',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Administrator privileges required',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  async remove(@Param('id') id: string) {
    try {
      return await this.courseManagementService.remove(id);
    } catch (error) {
      if (error.message.includes('not found')) {
        throw new NotFoundException(error.message);
      }
      throw new BadRequestException('Failed to delete course');
    }
  }

  @Patch(':courseId/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Publish a course (Admin only)',
    description:
      'Publish a course after comprehensive validation. The course must meet all requirements including content, instructors, and basic information.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The CUID of the course to publish',
    type: 'string',
    format: 'cuid',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course published successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Course validation failed or missing required information',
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
  async publishCourse(@Param('courseId') courseId: string) {
    try {
      return await this.coursePublishingService.publishCourse(courseId);
    } catch (error) {
      if (error.message === 'Course not found') {
        throw new NotFoundException('Course not found');
      }
      if (error.message === 'Course validation failed') {
        throw new BadRequestException(error.getResponse());
      }
      throw new BadRequestException('Failed to publish course');
    }
  }

  @Patch(':courseId/unpublish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Unpublish a course (set back to draft) (Admin only)',
    description:
      'Unpublish a course by setting it back to draft status. Cannot unpublish courses with active enrollments.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The CUID of the course to unpublish',
    type: 'string',
    format: 'cuid',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course unpublished successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Course cannot be unpublished (has active enrollments)',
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
  async unpublishCourse(@Param('courseId') courseId: string) {
    try {
      return await this.coursePublishingService.unpublishCourse(courseId);
    } catch (error) {
      if (error.message === 'Course not found') {
        throw new NotFoundException('Course not found');
      }
      if (error.message.includes('Cannot unpublish')) {
        throw new BadRequestException(error.message);
      }
      throw new BadRequestException('Failed to unpublish course');
    }
  }

  @Get(':courseId/validate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Validate course for publishing (Admin only)',
    description:
      'Validate a course against publishing requirements without actually publishing it. Returns validation errors and warnings.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The CUID of the course to validate',
    type: 'string',
    format: 'cuid',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course validation completed',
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
  async validateCourse(@Param('courseId') courseId: string) {
    try {
      return await this.coursePublishingService.validateCourse(courseId);
    } catch (error) {
      if (error.message === 'Course not found') {
        throw new NotFoundException('Course not found');
      }
      throw new BadRequestException('Failed to validate course');
    }
  }

  @Delete(':courseId/lessons/:lessonId/content/video')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Remove video content from a lesson (Admin only)',
    description:
      'Remove video content from a lesson. If lesson is published, it will be set to draft status and students will lose access immediately.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The CUID of the course',
    type: 'string',
    format: 'cuid',
  })
  @ApiParam({
    name: 'lessonId',
    description: 'The CUID of the lesson',
    type: 'string',
    format: 'cuid',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Video content removed successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Lesson has no video content to remove',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Lesson not found',
  })
  async removeLessonVideoContent(@Param('lessonId') lessonId: string) {
    try {
      return await this.lessonContentManagementService.removeLessonVideoContent(
        lessonId,
      );
    } catch (error) {
      if (error.message === 'Lesson not found') {
        throw new NotFoundException('Lesson not found');
      }
      if (error.message.includes('no video content')) {
        throw new BadRequestException(error.message);
      }
      throw new BadRequestException('Failed to remove video content');
    }
  }

  @Get(':courseId/lessons/:lessonId/content/removal-impact')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get impact preview for lesson content removal (Admin only)',
    description:
      'Preview the impact of removing video content from a lesson, including student enrollment and progress information.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The CUID of the course',
    type: 'string',
    format: 'cuid',
  })
  @ApiParam({
    name: 'lessonId',
    description: 'The CUID of the lesson',
    type: 'string',
    format: 'cuid',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Content removal impact information',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Lesson not found',
  })
  async getContentRemovalImpact(@Param('lessonId') lessonId: string) {
    try {
      return await this.lessonContentManagementService.getContentRemovalImpact(
        lessonId,
      );
    } catch (error) {
      if (error.message === 'Lesson not found') {
        throw new NotFoundException('Lesson not found');
      }
      throw new BadRequestException('Failed to get removal impact');
    }
  }

  @Delete(':id/hard')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Hard delete a course (Admin only)' })
  @ApiParam({ name: 'id', description: 'Course ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course permanently deleted',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Administrator privileges required',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Cannot delete a course with enrollments',
  })
  async hardDelete(@Param('id') id: string) {
    try {
      return await this.courseManagementService.hardDelete(id);
    } catch (error) {
      if (error.message.includes('not found')) {
        throw new NotFoundException(error.message);
      }
      if (
        error.message.includes('Cannot delete a course that has enrollments')
      ) {
        throw new BadRequestException(error.message);
      }
      throw new BadRequestException('Failed to permanently delete course');
    }
  }
}
