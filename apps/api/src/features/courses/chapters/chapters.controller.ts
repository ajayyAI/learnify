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
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "src/core/decorators/current-user.decorator";
import { Roles } from "src/core/decorators/roles.decorator";
import type { TUser } from "src/shared/types/user.types";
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
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a new chapter" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "moduleId", type: Number })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Chapter created successfully",
  })
  async create(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @CurrentUser() user: TUser,
    @Body() dto: CreateChapterDto,
  ) {
    return await this.chaptersService.create(moduleId, courseId, user, dto);
  }

  @Get()
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get all chapters for a module (instructor view)" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "moduleId", type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Chapters retrieved successfully",
  })
  async findAll(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @CurrentUser() user: TUser,
  ) {
    return await this.chaptersService.findAll(moduleId, courseId, user);
  }

  @Get(":id")
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get a chapter by ID (instructor view)" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "moduleId", type: Number })
  @ApiParam({ name: "id", type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Chapter retrieved successfully",
  })
  async findOne(
    @Param("id", ParseIntPipe) id: number,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @CurrentUser() user: TUser,
  ) {
    return await this.chaptersService.findOne(id, moduleId, user);
  }

  @Patch(":id")
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update a chapter" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "moduleId", type: Number })
  @ApiParam({ name: "id", type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Chapter updated successfully",
  })
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @CurrentUser() user: TUser,
    @Body() dto: UpdateChapterDto,
  ) {
    return await this.chaptersService.update(id, moduleId, user, dto);
  }

  @Delete(":id")
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Delete a chapter" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "moduleId", type: Number })
  @ApiParam({ name: "id", type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Chapter deleted successfully",
  })
  async remove(
    @Param("id", ParseIntPipe) id: number,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @CurrentUser() user: TUser,
  ) {
    return await this.chaptersService.delete(id, moduleId, user);
  }

  @Post("reorder")
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Reorder chapters in a module" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "moduleId", type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Chapters reordered successfully",
  })
  async reorder(
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @Param("courseId") courseId: string,
    @CurrentUser() user: TUser,
    @Body() dto: ReorderChaptersDto,
  ) {
    return await this.chaptersService.reorder(
      moduleId,
      courseId,
      user,
      dto.chapterIds,
    );
  }

  @Post(":id/publish")
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Publish a chapter" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "moduleId", type: Number })
  @ApiParam({ name: "id", type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Chapter published successfully",
  })
  async publish(
    @Param("id", ParseIntPipe) id: number,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @CurrentUser() user: TUser,
  ) {
    return await this.chaptersService.publish(id, moduleId, user);
  }

  @Post(":id/unpublish")
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Unpublish a chapter" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "moduleId", type: Number })
  @ApiParam({ name: "id", type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Chapter unpublished successfully",
  })
  async unpublish(
    @Param("id", ParseIntPipe) id: number,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @CurrentUser() user: TUser,
  ) {
    return await this.chaptersService.unpublish(id, moduleId, user);
  }
}
