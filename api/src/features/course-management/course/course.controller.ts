import { CurrentUser, Roles } from '@/core/decorators';
import {
  BadRequestException,
  Controller,
  DefaultValuePipe,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseBoolPipe,
  Query,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { PublishStatus, UserRole } from '@prisma/client';
import { Public } from '@thallesp/nestjs-better-auth';
import { CourseService } from './course.service';
import { CourseQueryDto } from './dto';

@ApiTags('courses')
@Controller({
  path: 'courses',
  version: '1',
})
export class CourseController {
  constructor(private readonly courseService: CourseService) {}

  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get paginated list of courses' })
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
    type: String,
    description: 'Field to order by',
    example: 'createdAt',
  })
  @ApiQuery({
    name: 'orderByDirection',
    required: false,
    enum: ['asc', 'desc'],
    description: 'Direction of ordering',
    example: 'desc',
  })
  @ApiQuery({
    name: 'categoryId',
    required: false,
    type: String,
    description: 'Filter by category ID',
  })
  @ApiQuery({
    name: 'creatorId',
    required: false,
    type: String,
    description: 'Filter by creator ID',
  })
  @ApiQuery({
    name: 'level',
    required: false,
    enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS'],
    description: 'Filter by course level',
    example: 'BEGINNER',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'],
    description: 'Filter by publish status',
    example: 'PUBLISHED',
  })
  @ApiQuery({
    name: 'searchTerm',
    required: false,
    type: String,
    description: 'Search term for course title or description',
    example: '',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of courses',
  })
  async findAll(
    @Query(
      new ValidationPipe({
        transform: true,
        transformOptions: { enableImplicitConversion: true },
        forbidNonWhitelisted: false,
      }),
    )
    query: CourseQueryDto,
    @CurrentUser() user?: { id: string; role: UserRole },
  ) {
    const isAdmin = user?.role === UserRole.ADMIN;

    if (query.status !== undefined) {
      if (query.status !== PublishStatus.PUBLISHED && !isAdmin) {
        throw new ForbiddenException(
          "You don't have permission to view non-published courses",
        );
      }
    } else if (!isAdmin) {
      query.status = PublishStatus.PUBLISHED;
    }

    return await this.courseService.findAll(query);
  }

  @Public()
  @Get('slug/:slug')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get course by slug' })
  @ApiParam({ name: 'slug', description: 'Course slug' })
  @ApiQuery({
    name: 'includeRelations',
    required: false,
    type: Boolean,
    description: 'Include related data like creator, category, chapters, etc.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course details',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Access denied for non-published course',
  })
  async findBySlug(
    @Param('slug') slug: string,
    @Query('includeRelations', new DefaultValuePipe(false), ParseBoolPipe)
    includeRelations: boolean,
  ) {
    return await this.courseService.findBySlug(slug, includeRelations);
  }

  @Get(':courseId/enrollment-status')
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get user enrollment status for a course' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Enrollment status for the course',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'User not authenticated',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid course ID',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  async getEnrollmentStatus(
    @Param('courseId') courseId: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    if (!courseId) {
      throw new BadRequestException('Course ID is required');
    }
    const accessStatus = await this.courseService.courseEnrollmentStatus(
      courseId,
      user.id,
    );

    return { accessStatus };
  }
}
