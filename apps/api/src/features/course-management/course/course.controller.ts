import { CurrentUser, Public, Roles } from "@/core/decorators";
import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseBoolPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  ValidationPipe,
} from "@nestjs/common";
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { PublishStatus, UserRole } from "@prisma/client";
import { CourseService } from "./course.service";
import {
  CourseQueryDto,
  CreateCourseDto,
  StatusUpdateDto,
  UpdateCourseDto,
} from "./dto";
import { UpdateLessonProgressDto } from "./dto/update-lesson-progress.dto";
import { CourseOwnerGuard } from "./guards/course-owner.guard";
import {
  CourseStatusResponse,
  CourseWatchingResponse,
  UpdateLessonProgressResponse,
} from "./interfaces";
import { CourseWatchingService } from "./services/course-watching.service";

@ApiTags("courses")
@Controller({
  path: "courses",
  version: "1",
})
export class CourseController {
  constructor(
    private readonly courseService: CourseService,
    private readonly courseWatchingService: CourseWatchingService,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a new course" })
  @ApiBody({ type: CreateCourseDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Course created successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data",
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Forbidden resource",
  })
  async create(
    @Body() createCourseDto: CreateCourseDto,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    return await this.courseService.create(createCourseDto, user.id);
  }

  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get paginated list of courses" })
  @ApiQuery({
    name: "skip",
    required: false,
    type: Number,
    description: "Number of items to skip for pagination",
    example: 0,
  })
  @ApiQuery({
    name: "take",
    required: false,
    type: Number,
    description: "Number of items to take for pagination",
    example: 10,
  })
  @ApiQuery({
    name: "orderByField",
    required: false,
    type: String,
    description: "Field to order by",
    example: "createdAt",
  })
  @ApiQuery({
    name: "orderByDirection",
    required: false,
    enum: ["asc", "desc"],
    description: "Direction of ordering",
    example: "desc",
  })
  @ApiQuery({
    name: "categoryId",
    required: false,
    type: String,
    description: "Filter by category ID",
  })
  @ApiQuery({
    name: "creatorId",
    required: false,
    type: String,
    description: "Filter by creator ID",
  })
  @ApiQuery({
    name: "level",
    required: false,
    enum: ["BEGINNER", "INTERMEDIATE", "ADVANCED", "ALL_LEVELS"],
    description: "Filter by course level",
    example: "BEGINNER",
  })
  @ApiQuery({
    name: "status",
    required: false,
    enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
    description: "Filter by publish status",
    example: "PUBLISHED",
  })
  @ApiQuery({
    name: "searchTerm",
    required: false,
    type: String,
    description: "Search term for course title or description",
    example: "",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "List of courses",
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

  @Get(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get course by ID" })
  @ApiParam({ name: "id", description: "Course ID" })
  @ApiQuery({
    name: "includeRelations",
    required: false,
    type: Boolean,
    description: "Include related data like creator, category, chapters, etc.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course details",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Course not found",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Access denied for non-published course",
  })
  async findOne(
    @Param("id") id: string,
    @Query("includeRelations", new DefaultValuePipe(false), ParseBoolPipe)
    includeRelations: boolean,
    @CurrentUser() user?: { id: string; role: UserRole },
  ) {
    const course = await this.courseService.findById(id, includeRelations);

    if (course.status !== PublishStatus.PUBLISHED) {
      if (!user) {
        throw new ForbiddenException("Access denied for non-published course");
      }

      const isAdmin = user.role === UserRole.ADMIN;
      const isCreator = course.creatorId === user.id;

      if (!(isAdmin || isCreator)) {
        throw new ForbiddenException("Access denied for non-published course");
      }
    }

    return course;
  }

  @Public()
  @Get("slug/:slug")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get course by slug" })
  @ApiParam({ name: "slug", description: "Course slug" })
  @ApiQuery({
    name: "includeRelations",
    required: false,
    type: Boolean,
    description: "Include related data like creator, category, chapters, etc.",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course details",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Course not found",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Access denied for non-published course",
  })
  async findBySlug(
    @Param("slug") slug: string,
    @Query("includeRelations", new DefaultValuePipe(false), ParseBoolPipe)
    includeRelations: boolean,
    @CurrentUser() user?: { id: string; role: UserRole },
  ) {
    const course = await this.courseService.findBySlug(slug, includeRelations);
    if (course.status !== PublishStatus.PUBLISHED) {
      if (!user) {
        throw new ForbiddenException("Access denied for non-published course");
      }
      const isAdmin = user.role === UserRole.ADMIN;
      if (!isAdmin) {
        throw new ForbiddenException("Access denied for non-published course");
      }
    }

    return course;
  }

  @Patch(":id")
  @Roles(UserRole.ADMIN)
  @UseGuards(CourseOwnerGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update a course" })
  @ApiParam({ name: "id", description: "Course ID" })
  @ApiBody({ type: UpdateCourseDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data",
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Forbidden resource",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Course not found",
  })
  async update(
    @Param("id") id: string,
    @Body() updateCourseDto: UpdateCourseDto,
  ) {
    return await this.courseService.update(id, updateCourseDto);
  }

  @Patch(":id/status")
  @Roles(UserRole.ADMIN)
  @UseGuards(CourseOwnerGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update course status" })
  @ApiParam({ name: "id", description: "Course ID" })
  @ApiBody({ type: StatusUpdateDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Status updated successfully",
    type: CourseStatusResponse,
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Forbidden resource",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Course not found",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid status or missing requirements",
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: "Status transition not allowed",
  })
  async updateStatus(
    @Param("id") id: string,
    @Body() statusUpdateDto: StatusUpdateDto,
  ) {
    return await this.courseService.updateStatus(id, statusUpdateDto);
  }

  @Delete(":id")
  @Roles(UserRole.ADMIN)
  @UseGuards(CourseOwnerGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Soft delete a course" })
  @ApiParam({ name: "id", description: "Course ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course deleted successfully",
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Forbidden resource",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Course not found",
  })
  async remove(@Param("id") id: string) {
    return await this.courseService.remove(id);
  }

  @Delete(":id/hard")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Hard delete a course (admin only)" })
  @ApiParam({ name: "id", description: "Course ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course permanently deleted",
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Forbidden resource",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Course not found",
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: "Cannot delete a course with enrollments",
  })
  async hardDelete(@Param("id") id: string) {
    return await this.courseService.hardDelete(id);
  }

  @Public()
  @Get("/course-watching/:slug")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get course data optimized for watching experience",
  })
  @ApiParam({ name: "slug", description: "Course slug" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course data with access control and progress information",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Course not found",
  })
  async getCourseForWatching(
    @Param("slug") slug: string,
    @CurrentUser() user?: { id: string; role: UserRole },
  ): Promise<CourseWatchingResponse> {
    try {
      return await this.courseWatchingService.getCourseForWatching(
        slug,
        user?.id,
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      throw new ForbiddenException("Access denied for this course");
    }
  }

  @Patch("/course-watching/lesson/:lessonId/progress")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update lesson progress" })
  @ApiParam({ name: "lessonId", description: "Lesson ID" })
  @ApiBody({ type: UpdateLessonProgressDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Updated lesson progress",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Lesson not found",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "User not enrolled in course",
  })
  async updateLessonProgress(
    @Param("lessonId") lessonId: string,
    @Body(new ValidationPipe({ transform: true }))
    updateDto: UpdateLessonProgressDto,
    @CurrentUser() user: { id: string; role: UserRole },
  ): Promise<UpdateLessonProgressResponse> {
    return await this.courseWatchingService.updateLessonProgress(
      lessonId,
      user.id,
      updateDto,
    );
  }
}
