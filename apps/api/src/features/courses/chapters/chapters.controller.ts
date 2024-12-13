import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "src/core/decorators/current-user.decorator";
import { Roles } from "src/core/decorators/roles.decorator";
import { ChaptersService } from "./chapters.service";
import { CreateChapterDto } from "./dto/create-chapter.dto";
import { ReorderChaptersDto } from "./dto/reorder-chapters.dto";
import { UpdateChapterDto } from "./dto/update-chapter.dto";

@ApiTags("Course Chapters")
@ApiBearerAuth("access-token")
@Controller({
  path: "courses/:courseId/modules/:moduleId/chapters",
  version: "1",
})
export class ChaptersController {
  constructor(private readonly chaptersService: ChaptersService) {}

  @Post()
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a new chapter" })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Chapter created successfully",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      "User does not have permission to create chapters in this module",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Module or course not found",
  })
  async create(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @CurrentUser("id") userId: string,
    @Body() dto: CreateChapterDto,
  ) {
    return await this.chaptersService.create(moduleId, courseId, userId, dto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get all chapters for a module" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Chapters retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Module or course not found",
  })
  async findAll(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @CurrentUser("id") userId?: string,
  ) {
    return await this.chaptersService.findAll(moduleId, courseId, userId);
  }

  @Get(":chapterId")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get a specific chapter" })
  @ApiParam({ name: "chapterId", type: "number" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Chapter retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Chapter or module or course not found",
  })
  async findOne(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @Param("chapterId", ParseIntPipe) chapterId: number,
    @CurrentUser("id") userId?: string,
  ) {
    return await this.chaptersService.findOne(
      chapterId,
      moduleId,
      courseId,
      userId,
    );
  }

  @Patch(":chapterId")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update a chapter" })
  @ApiParam({ name: "chapterId", type: "number" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Chapter updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      "User does not have permission to update chapters in this module",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Chapter or module or course not found",
  })
  async update(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @Param("chapterId", ParseIntPipe) chapterId: number,
    @CurrentUser("id") userId: string,
    @Body() dto: UpdateChapterDto,
  ) {
    return await this.chaptersService.update(
      chapterId,
      moduleId,
      courseId,
      userId,
      dto,
    );
  }

  @Delete(":chapterId")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a chapter" })
  @ApiParam({ name: "chapterId", type: "number" })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: "Chapter deleted successfully",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      "User does not have permission to delete chapters in this module",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Chapter or module or course not found",
  })
  async remove(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @Param("chapterId", ParseIntPipe) chapterId: number,
    @CurrentUser("id") userId: string,
  ) {
    await this.chaptersService.remove(chapterId, moduleId, courseId, userId);
  }

  @Post("reorder")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Reorder chapters" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Chapters reordered successfully",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      "User does not have permission to reorder chapters in this module",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Module or course not found",
  })
  async reorder(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @CurrentUser("id") userId: string,
    @Body() dto: ReorderChaptersDto,
  ) {
    return await this.chaptersService.reorder(
      moduleId,
      courseId,
      userId,
      dto.chapterIds,
    );
  }

  @Patch(":chapterId/publish")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Publish a chapter" })
  @ApiParam({ name: "chapterId", type: "number" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Chapter published successfully",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      "User does not have permission to publish chapters in this module",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Chapter or module or course not found",
  })
  async publish(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @Param("chapterId", ParseIntPipe) chapterId: number,
    @CurrentUser("id") userId: string,
  ) {
    return await this.chaptersService.publish(
      chapterId,
      moduleId,
      courseId,
      userId,
    );
  }

  @Patch(":chapterId/unpublish")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Unpublish a chapter" })
  @ApiParam({ name: "chapterId", type: "number" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Chapter unpublished successfully",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      "User does not have permission to unpublish chapters in this module",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Chapter or module or course not found",
  })
  async unpublish(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @Param("chapterId", ParseIntPipe) chapterId: number,
    @CurrentUser("id") userId: string,
  ) {
    return await this.chaptersService.unpublish(
      chapterId,
      moduleId,
      courseId,
      userId,
    );
  }

  @Post(":chapterId/progress")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update chapter progress" })
  @ApiParam({ name: "chapterId", type: "number" })
  @ApiQuery({ name: "enrollmentId", type: "number" })
  @ApiQuery({ name: "watchTimeSeconds", type: "number" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Progress updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Chapter or module or course not found",
  })
  async updateProgress(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @Param("chapterId", ParseIntPipe) chapterId: number,
    @Query("enrollmentId", ParseIntPipe) enrollmentId: number,
    @Query("watchTimeSeconds", ParseIntPipe) watchTimeSeconds: number,
  ) {
    return await this.chaptersService.updateProgress(
      chapterId,
      moduleId,
      courseId,
      enrollmentId,
      watchTimeSeconds,
    );
  }
}
