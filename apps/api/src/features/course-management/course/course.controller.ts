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
  Param,
  ParseBoolPipe,
  Patch,
  Post,
  Query,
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
import { CourseQueryDto, CreateCourseDto, UpdateCourseDto } from "./dto";

@ApiTags("courses")
@Controller({
  path: "courses",
  version: "1",
})
export class CourseController {
  constructor(private readonly courseService: CourseService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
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
  })
  @ApiQuery({
    name: "status",
    required: false,
    enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
    description: "Filter by publish status",
  })
  @ApiQuery({
    name: "searchTerm",
    required: false,
    type: String,
    description: "Search term for course title or description",
  })
  @ApiQuery({
    name: "includeRelations",
    required: false,
    type: Boolean,
    description: "Include course relations (creator, category, etc.)",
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
    if (query.status && query.status !== PublishStatus.PUBLISHED) {
      if (!user) {
        throw new ForbiddenException(
          "Authentication required to view non-published courses",
        );
      }

      const isAdmin = user.role === UserRole.ADMIN;
      const isInstructor = user.role === UserRole.INSTRUCTOR;

      if (!(isAdmin || isInstructor)) {
        throw new ForbiddenException(
          "You don't have permission to view non-published courses",
        );
      }

      if (isInstructor) {
        query.creatorId = user.id;
      }
    }

    return await this.courseService.findAll(query);
  }

  @Public()
  @Get(":id")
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
      const isCreator = course.creatorId === user.id;

      if (!(isAdmin || isCreator)) {
        throw new ForbiddenException("Access denied for non-published course");
      }
    }

    return course;
  }

  @Patch(":id")
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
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
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        "You don't have permission to update this course",
      );
    }
    return await this.courseService.update(id, updateCourseDto);
  }

  @Delete(":id")
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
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
  async remove(
    @Param("id") id: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    const course = await this.courseService.findById(id);

    if (user.role !== UserRole.ADMIN && course.creatorId !== user.id) {
      throw new ForbiddenException(
        "You don't have permission to delete this course",
      );
    }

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

  @Post(":id/instructors/:instructorId")
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Add instructor to course" })
  @ApiParam({ name: "id", description: "Course ID" })
  @ApiParam({ name: "instructorId", description: "Instructor user ID" })
  @ApiQuery({
    name: "isFeatured",
    required: false,
    type: Boolean,
    description: "Whether the instructor is featured",
  })
  @ApiQuery({
    name: "canEdit",
    required: false,
    type: Boolean,
    description: "Whether the instructor can edit the course",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Instructor added successfully",
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Forbidden resource",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Course or instructor not found",
  })
  async addInstructor(
    @Param("id") id: string,
    @Param("instructorId") instructorId: string,
    @Query("isFeatured", new DefaultValuePipe(false), ParseBoolPipe)
    isFeatured: boolean,
    @Query("canEdit", new DefaultValuePipe(false), ParseBoolPipe)
    canEdit: boolean,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    const course = await this.courseService.findById(id);

    if (user.role !== UserRole.ADMIN && course.creatorId !== user.id) {
      throw new ForbiddenException(
        "You don't have permission to add instructors to this course",
      );
    }

    await this.courseService.addInstructor(
      id,
      instructorId,
      isFeatured,
      canEdit,
    );
    return { message: "Instructor added successfully" };
  }

  @Delete(":id/instructors/:instructorId")
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Remove instructor from course" })
  @ApiParam({ name: "id", description: "Course ID" })
  @ApiParam({ name: "instructorId", description: "Instructor user ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Instructor removed successfully",
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Forbidden resource",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Course or instructor not found",
  })
  async removeInstructor(
    @Param("id") id: string,
    @Param("instructorId") instructorId: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    const course = await this.courseService.findById(id);

    if (user.role !== UserRole.ADMIN && course.creatorId !== user.id) {
      throw new ForbiddenException(
        "You don't have permission to remove instructors from this course",
      );
    }

    await this.courseService.removeInstructor(id, instructorId);
    return { message: "Instructor removed successfully" };
  }

  @Post(":id/publish")
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Publish a course" })
  @ApiParam({ name: "id", description: "Course ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course published successfully",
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
    description: "Course cannot be published (missing required content)",
  })
  async publishCourse(
    @Param("id") id: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    const course = await this.courseService.findById(id);

    const isAdmin = user.role === UserRole.ADMIN;
    const isCreator = course.creatorId === user.id;

    if (!(isAdmin || isCreator)) {
      throw new ForbiddenException(
        "You don't have permission to publish this course",
      );
    }

    return await this.courseService.publishCourse(id);
  }

  @Post(":id/unpublish")
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Unpublish a course (set to DRAFT)" })
  @ApiParam({ name: "id", description: "Course ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course unpublished successfully",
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
    description: "Course cannot be unpublished (has active enrollments)",
  })
  async unpublishCourse(
    @Param("id") id: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    const course = await this.courseService.findById(id);

    const isAdmin = user.role === UserRole.ADMIN;
    const isCreator = course.creatorId === user.id;

    if (!(isAdmin || isCreator)) {
      throw new ForbiddenException(
        "You don't have permission to unpublish this course",
      );
    }

    return await this.courseService.unpublishCourse(id);
  }

  @Post(":id/archive")
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Archive a course" })
  @ApiParam({ name: "id", description: "Course ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course archived successfully",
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
    description: "Course cannot be archived (has active enrollments)",
  })
  async archiveCourse(
    @Param("id") id: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    const course = await this.courseService.findById(id);

    const isAdmin = user.role === UserRole.ADMIN;
    const isCreator = course.creatorId === user.id;

    if (!(isAdmin || isCreator)) {
      throw new ForbiddenException(
        "You don't have permission to archive this course",
      );
    }
    return await this.courseService.archiveCourse(id);
  }

  @Post(":id/unarchive")
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Unarchive a course (set to DRAFT)" })
  @ApiParam({ name: "id", description: "Course ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course unarchived successfully",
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
    description: "Course is not archived",
  })
  async unarchiveCourse(
    @Param("id") id: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ) {
    const course = await this.courseService.findById(id);

    const isAdmin = user.role === UserRole.ADMIN;
    const isCreator = course.creatorId === user.id;

    if (!(isAdmin || isCreator)) {
      throw new ForbiddenException(
        "You don't have permission to unarchive this course",
      );
    }
    return await this.courseService.unarchiveCourse(id);
  }
}
