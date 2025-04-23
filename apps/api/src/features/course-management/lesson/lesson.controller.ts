import { CurrentUser, Public, Roles } from "@/core/decorators";
import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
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
import { ContentType, Lesson, LessonProgress, UserRole } from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import {
  CreateLessonDto,
  LessonProgressUpdateDto,
  LessonQueryDto,
  ReorderLessonDto,
  StatusUpdateDto,
  UpdateLessonDto,
} from "./dto";
import { LessonService } from "./lesson.service";
import { LessonProgressUpdateResult } from "./types/lesson-progress.types";
import { ReorderLessonsResult } from "./types/lesson.types";

/**
 * Controller for handling lesson-related requests
 */
@ApiTags("lessons")
@Controller({
  path: "lessons",
  version: "1",
})
export class LessonController {
  constructor(private readonly lessonService: LessonService) {}

  /**
   * Create a new lesson
   */
  @Post()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a new lesson" })
  @ApiBody({ type: CreateLessonDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Lesson created successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Chapter not found",
  })
  async create(@Body() createLessonDto: CreateLessonDto): Promise<Lesson> {
    return await this.lessonService.create(createLessonDto);
  }

  /**
   * Get all lessons with pagination and filtering
   */
  @Get()
  @Roles(UserRole.ADMIN, UserRole.STUDENT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get paginated list of lessons" })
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
    description: "Field to order by (e.g., 'displayOrder', 'createdAt')",
    example: "displayOrder",
  })
  @ApiQuery({
    name: "orderByDirection",
    required: false,
    type: String,
    enum: ["asc", "desc"],
    description: "Direction of ordering",
    example: "desc",
  })
  @ApiQuery({
    name: "chapterId",
    required: false,
    type: String,
    description: "Filter by chapter ID",
  })
  @ApiQuery({
    name: "contentType",
    required: false,
    type: String,
    enum: Object.values(ContentType),
    description: "Filter by content type",
    example: "VIDEO",
  })
  @ApiQuery({
    name: "isFreePreview",
    required: false,
    type: Boolean,
    description: "Filter by free preview status",
    example: false,
  })
  @ApiQuery({
    name: "includeContent",
    required: false,
    type: Boolean,
    description: "Include full content in the response",
    example: false,
  })
  @ApiQuery({
    name: "includeResources",
    required: false,
    type: Boolean,
    description: "Include lesson resources",
    example: false,
  })
  @ApiResponse({ status: HttpStatus.OK, description: "List of lessons" })
  async findAll(
    @Query(
      new ValidationPipe({
        transform: true,
        transformOptions: { enableImplicitConversion: true },
        forbidNonWhitelisted: false,
      }),
    )
    query: LessonQueryDto,
    @CurrentUser() user: { role: UserRole },
  ): Promise<PaginatedResponse<Lesson>> {
    const onlyPublished = !user || user.role !== UserRole.ADMIN;
    return await this.lessonService.findAll(query, onlyPublished);
  }

  /**
   * Get a specific lesson by ID
   */
  @Get(":id")
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get lesson by ID" })
  @ApiParam({ name: "id", description: "Lesson ID" })
  @ApiQuery({
    name: "includeResources",
    required: false,
    type: Boolean,
    description: "Include lesson resources",
    example: false,
  })
  @ApiQuery({
    name: "includeMedia",
    required: false,
    type: Boolean,
    description: "Include lesson media",
    example: false,
  })
  @ApiResponse({ status: HttpStatus.OK, description: "Lesson details" })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Lesson not found",
  })
  async findOne(
    @Param("id") id: string,
    @Query("includeResources", new DefaultValuePipe(false), ParseBoolPipe)
    includeResources: boolean,
    @Query("includeMedia", new DefaultValuePipe(false), ParseBoolPipe)
    includeMedia: boolean,
    @CurrentUser() user?: { id: string; role: UserRole },
  ): Promise<Lesson> {
    const onlyPublished = user?.role !== UserRole.ADMIN;
    return await this.lessonService.findOne(
      id,
      onlyPublished,
      includeResources,
      includeMedia,
      user?.id,
      user?.role,
    );
  }

  /**
   * Update a lesson
   */
  @Patch(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update a lesson" })
  @ApiParam({ name: "id", description: "Lesson ID" })
  @ApiBody({ type: UpdateLessonDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Lesson updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Lesson not found",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data",
  })
  async update(
    @Param("id") id: string,
    @Body() updateLessonDto: UpdateLessonDto,
  ): Promise<Lesson> {
    return await this.lessonService.update(id, updateLessonDto);
  }

  /**
   * Update lesson status (publish/unpublish)
   */
  @Patch(":id/status")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update lesson publication status" })
  @ApiParam({ name: "id", description: "Lesson ID" })
  @ApiBody({ type: StatusUpdateDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Lesson status updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Lesson not found",
  })
  async updateStatus(
    @Param("id") id: string,
    @Body() statusUpdateDto: StatusUpdateDto,
  ): Promise<Lesson> {
    return await this.lessonService.updateStatus(id, statusUpdateDto);
  }

  /**
   * Delete a lesson
   */
  @Delete(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Delete a lesson" })
  @ApiParam({ name: "id", description: "Lesson ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Lesson deleted successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Lesson not found",
  })
  async remove(@Param("id") id: string): Promise<Lesson> {
    return await this.lessonService.remove(id);
  }

  /**
   * Reorder a lesson to a new position
   */
  @Post("reorder")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Reorder a lesson to a new position" })
  @ApiBody({ type: ReorderLessonDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Lesson reordered successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Lesson not found",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid reorder data",
  })
  async reorderLesson(
    @Body() reorderLessonDto: ReorderLessonDto,
  ): Promise<ReorderLessonsResult> {
    return await this.lessonService.reorder(reorderLessonDto);
  }

  /**
   * Update progress for a specific lesson
   */
  @Patch(":id/progress")
  @Roles(UserRole.ADMIN, UserRole.STUDENT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update progress for a lesson" })
  @ApiParam({ name: "id", description: "Lesson ID" })
  @ApiBody({ type: LessonProgressUpdateDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Lesson progress updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Lesson or enrollment not found",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid progress data",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "User does not have access to this enrollment",
  })
  async updateProgress(
    @Param("id") id: string,
    @Body() progressUpdateDto: LessonProgressUpdateDto,
    @CurrentUser() user: { id: string; role: UserRole },
  ): Promise<LessonProgressUpdateResult> {
    return await this.lessonService.updateProgress(
      id,
      progressUpdateDto,
      user.id,
      user.role,
    );
  }

  /**
   * Mark a lesson as completed
   */
  @Patch(":id/complete")
  @Roles(UserRole.ADMIN, UserRole.STUDENT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Mark a lesson as completed" })
  @ApiParam({ name: "id", description: "Lesson ID" })
  @ApiQuery({
    name: "enrollmentId",
    required: true,
    type: String,
    description: "Enrollment ID",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Lesson marked as completed successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Lesson or enrollment not found",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "User does not have access to this enrollment",
  })
  async markCompleted(
    @Param("id") id: string,
    @Query("enrollmentId") enrollmentId: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ): Promise<LessonProgressUpdateResult> {
    return await this.lessonService.markLessonCompleted(
      id,
      enrollmentId,
      user.id,
      user.role,
    );
  }

  /**
   * Get progress for a specific lesson in an enrollment
   */
  @Get(":id/progress")
  @Roles(UserRole.ADMIN, UserRole.STUDENT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get progress for a specific lesson" })
  @ApiParam({ name: "id", description: "Lesson ID" })
  @ApiQuery({
    name: "enrollmentId",
    required: true,
    type: String,
    description: "Enrollment ID",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Lesson progress retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Lesson or enrollment not found",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "User does not have access to this enrollment",
  })
  async getLessonProgress(
    @Param("id") id: string,
    @Query("enrollmentId") enrollmentId: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ): Promise<LessonProgress | null> {
    return await this.lessonService.getLessonProgress(
      id,
      enrollmentId,
      user.id,
      user.role,
    );
  }

  /**
   * Get all progress records for an enrollment
   */
  @Get("enrollment/:enrollmentId/progress")
  @Roles(UserRole.ADMIN, UserRole.STUDENT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get all progress records for an enrollment" })
  @ApiParam({ name: "enrollmentId", description: "Enrollment ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Enrollment progress retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Enrollment not found",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "User does not have access to this enrollment",
  })
  async getAllProgressForEnrollment(
    @Param("enrollmentId") enrollmentId: string,
    @CurrentUser() user: { id: string; role: UserRole },
  ): Promise<LessonProgress[]> {
    return await this.lessonService.getAllProgressForEnrollment(
      enrollmentId,
      user.id,
      user.role,
    );
  }
}
