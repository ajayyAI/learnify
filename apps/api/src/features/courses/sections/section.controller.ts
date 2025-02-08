import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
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
import { Section } from "@prisma/client";
import { CurrentUser } from "src/core/decorators/current-user.decorator";
import { Roles } from "src/core/decorators/roles.decorator";
import type { TUser } from "src/shared/types/user.types";
import {
  CreateSectionDto,
  ReorderSectionDto,
  UpdateSectionDto,
} from "./dto/section.dto";
import { SectionService } from "./section.service";

@ApiTags("Course Section")
@ApiBearerAuth("access-token")
@Controller({
  path: "courses/:courseId/sections",
  version: "1",
})
export class SectionController {
  constructor(private readonly sectionService: SectionService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a new section" })
  @ApiParam({ name: "courseId", type: String })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Section created successfully",
  })
  async create(
    @Param("courseId") courseId: string,
    @Body() createSectionDto: CreateSectionDto,
  ): Promise<Section> {
    return await this.sectionService.create(courseId, createSectionDto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get all sections for a course" })
  @ApiParam({ name: "courseId", type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Sections retrieved successfully",
  })
  async findAll(
    @Param("courseId") courseId: string,
    @CurrentUser() user: TUser,
  ): Promise<Section[]> {
    return await this.sectionService.findAll(courseId, user);
  }

  @Get(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get a section by ID" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "id", type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Section retrieved successfully",
  })
  async findOne(
    @Param("id") sectionId: string,
    @Param("courseId") courseId: string,
    @CurrentUser() user: TUser,
  ): Promise<Section> {
    return await this.sectionService.findOne(sectionId, courseId, user);
  }

  @Patch("reorder")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Reorder a section relative to another section",
    description:
      "Move a section before or after another section using lexicographical ordering",
  })
  @ApiParam({ name: "courseId", type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Section reordered successfully",
  })
  async reorder(
    @Param("courseId") courseId: string,
    @Body() dto: ReorderSectionDto,
  ): Promise<void> {
    return await this.sectionService.reorder(
      dto.sourceSectionId,
      dto.targetSectionId,
      dto.position,
      courseId,
    );
  }

  @Patch(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update a section" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "id", type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Section updated successfully",
  })
  async update(
    @Param("id") sectionId: string,
    @Param("courseId") courseId: string,
    @Body() updateSectionDto: UpdateSectionDto,
  ): Promise<Section> {
    return await this.sectionService.update(
      sectionId,
      courseId,
      updateSectionDto,
    );
  }

  @Delete(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a section" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "id", type: String })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: "Section deleted successfully",
  })
  async remove(
    @Param("id") sectionId: string,
    @Param("courseId") courseId: string,
  ): Promise<void> {
    return await this.sectionService.remove(sectionId, courseId);
  }

  @Post(":id/publish")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Publish a section" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "id", type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Section published successfully",
  })
  async publish(
    @Param("id") sectionId: string,
    @Param("courseId") courseId: string,
  ): Promise<void> {
    return await this.sectionService.publish(sectionId, courseId);
  }

  @Post(":id/unpublish")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Unpublish a section" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "id", type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Section unpublished successfully",
  })
  async unpublish(
    @Param("id") sectionId: string,
    @Param("courseId") courseId: string,
  ): Promise<void> {
    return await this.sectionService.unpublish(sectionId, courseId);
  }
}
