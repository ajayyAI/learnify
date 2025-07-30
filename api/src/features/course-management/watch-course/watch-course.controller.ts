import { CurrentUser, Roles } from '@/core/decorators';
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Patch,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Public } from '@thallesp/nestjs-better-auth';
import { UpdateLessonProgressDto } from './dto/update-lesson-progress.dto';
import {
  CourseDetails,
  CourseMetadata,
  CourseStructure,
  LessonDetails,
} from './interfaces/watching.interface';
import { WatchCourseService } from './watch-course.service';

@ApiTags('course Watching')
@Controller({
  path: 'courses',
  version: '1',
})
export class WatchCourseController {
  constructor(private readonly courseWatchingService: WatchCourseService) {}

  /**
   * Get course metadata - lightweight course information
   */
  @Public()
  @Get('/:slug/metadata')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get course metadata (lightweight information)',
  })
  @ApiParam({ name: 'slug', description: 'Course slug' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Basic course information',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  async getCourseMetadata(
    @Param('slug') slug: string,
    @CurrentUser() user?: { id: string; role: UserRole },
  ): Promise<CourseMetadata> {
    try {
      return await this.courseWatchingService.getCourseMetadata(slug, user?.id);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new ForbiddenException('Access denied for this course');
    }
  }

  /**
   * Get detailed course information
   */
  @Public()
  @Get('/:slug/details')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get detailed course information',
  })
  @ApiParam({ name: 'slug', description: 'Course slug' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Detailed course information',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  async getCourseDetails(
    @Param('slug') slug: string,
    @CurrentUser() user?: { id: string; role: UserRole },
  ): Promise<CourseDetails> {
    try {
      return await this.courseWatchingService.getCourseDetails(slug, user?.id);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new ForbiddenException('Access denied for this course');
    }
  }

  /**
   * Get course structure (chapters and lessons)
   */
  @Public()
  @Get('/:slug/structure')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get course structure (chapters and lessons)',
  })
  @ApiParam({ name: 'slug', description: 'Course slug' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course structure with chapters and lesson summaries',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  async getCourseStructure(
    @Param('slug') slug: string,
    @CurrentUser() user?: { id: string; role: UserRole },
  ): Promise<CourseStructure> {
    try {
      return await this.courseWatchingService.getCourseStructure(
        slug,
        user?.id,
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new ForbiddenException('Access denied for this course');
    }
  }

  /**
   * Get detailed lesson information
   */
  @Public()
  @Get('/lesson/:lessonId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get detailed lesson information',
  })
  @ApiParam({ name: 'lessonId', description: 'Lesson ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Detailed lesson information',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Lesson not found',
  })
  async getLessonDetails(
    @Param('lessonId') lessonId: string,
    @CurrentUser() user?: { id: string; role: UserRole },
  ): Promise<LessonDetails> {
    try {
      return await this.courseWatchingService.getLessonDetails(
        lessonId,
        user?.id,
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new ForbiddenException('Access denied for this lesson');
    }
  }

  /**
   * Get user progress for a course
   */
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @Get('/:courseId/progress')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get user progress for a course',
  })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User progress information',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found or user not enrolled',
  })
  async getUserProgress(
    @Param('courseId') courseId: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    try {
      return await this.courseWatchingService.getUserProgress(
        courseId,
        user.id,
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new ForbiddenException('Access denied for this course');
    }
  }

  /**
   * Update lesson progress
   */
  @Patch('/lesson/:lessonId/progress')
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update lesson progress' })
  @ApiParam({ name: 'lessonId', description: 'Lesson ID' })
  @ApiBody({ type: UpdateLessonProgressDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Updated lesson progress',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Lesson not found',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'User not enrolled in course',
  })
  async updateLessonProgress(
    @Param('lessonId') lessonId: string,
    @Body(new ValidationPipe({ transform: true }))
    updateDto: UpdateLessonProgressDto,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    return await this.courseWatchingService.updateLessonProgress(
      lessonId,
      user.id,
      updateDto,
    );
  }

  @Public()
  @Get('/:slug/last-accessed-lesson')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get the last accessed or first lesson ID for a course',
    description:
      'For authenticated users: Returns the last accessed lesson ID from their enrollment. For unauthenticated users: Returns the first lesson ID of the course.',
  })
  @ApiParam({ name: 'slug', description: 'Course slug' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns the last accessed lesson ID or first lesson ID',
    schema: {
      type: 'object',
      properties: {
        lessonId: { type: 'string' },
        isFirstLesson: { type: 'boolean' },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found or has no lessons',
  })
  async getLastAccessedLesson(
    @Param('slug') slug: string,
    @CurrentUser() user?: { id: string; role: UserRole },
  ) {
    try {
      return await this.courseWatchingService.getLastAccessedLessonId(
        slug,
        user?.id,
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      // Don't expose enrollment status for unauthenticated users
      throw new NotFoundException('Course not found');
    }
  }
}
