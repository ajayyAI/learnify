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
import { ZodValidationPipe } from "nestjs-zod";
import { CurrentUser } from "src/core/decorators/current-user.decorator";
import { Roles } from "src/core/decorators/roles.decorator";
import type { TUser } from "src/shared/types/user.types";
import { ContentsService } from "./contents.service";
import { ContentResponseDto } from "./dto/content-response.dto";
import {
  CreateContentDto,
  ReorderContentDto,
  UpdateContentDto,
} from "./dto/content.dto";

@ApiTags("Course Content")
@ApiBearerAuth("access-token")
@Controller({
  path: "sections/:sectionId/contents",
  version: "1",
})
export class ContentsController {
  constructor(private readonly contentsService: ContentsService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Create new content in a section",
    description:
      "Creates a new content item in the specified section. Content type can be VIDEO, DOCUMENT, QUIZ, or ASSIGNMENT.",
  })
  @ApiParam({
    name: "sectionId",
    type: String,
    description: "ID of the section to create content in",
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Content created successfully",
    type: ContentResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data or validation failed",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Section not found",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "User is not authenticated",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "User does not have required permissions",
  })
  async create(
    @Param("sectionId") sectionId: string,
    @Body(ZodValidationPipe) createContentDto: CreateContentDto,
    @CurrentUser() user: TUser,
  ): Promise<ContentResponseDto> {
    return await this.contentsService.create(sectionId, createContentDto, user);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get all contents in a section",
    description:
      "Retrieves all content items in the specified section that the user has access to view.",
  })
  @ApiParam({
    name: "sectionId",
    type: String,
    description: "ID of the section to get contents from",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Contents retrieved successfully",
    type: [ContentResponseDto],
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Section not found",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "User is not authenticated",
  })
  async findAll(
    @Param("sectionId") sectionId: string,
    @CurrentUser() user: TUser,
  ): Promise<ContentResponseDto[]> {
    return await this.contentsService.findAll(sectionId, user);
  }

  @Get(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get content by ID",
    description:
      "Retrieves a specific content item by its ID if the user has access to view it.",
  })
  @ApiParam({
    name: "sectionId",
    type: String,
    description: "ID of the section containing the content",
  })
  @ApiParam({
    name: "id",
    type: String,
    description: "ID of the content to retrieve",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Content retrieved successfully",
    type: ContentResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Content or section not found",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "User is not authenticated",
  })
  async findOne(
    @Param("id") contentId: string,
    @Param("sectionId") sectionId: string,
    @CurrentUser() user: TUser,
  ): Promise<ContentResponseDto> {
    return await this.contentsService.findOne(contentId, sectionId, user);
  }


  @Patch("reorder")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Reorder content position",
    description:
      "Changes the position of a content item relative to another content item. Only admins can reorder content.",
  })
  @ApiParam({
    name: "sectionId",
    type: String,
    description: "ID of the section containing the content",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Content reordered successfully",
    type: ContentResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data or validation failed",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Content or section not found",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "User is not authenticated",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "User does not have required permissions",
  })
  async reorder(
    @Param("sectionId") sectionId: string,
    @Body(ZodValidationPipe) reorderDto: ReorderContentDto,
    @CurrentUser() user: TUser,
  ): Promise<ContentResponseDto> {
    return await this.contentsService.reorder(
      reorderDto.sourceContentId,
      sectionId,
      reorderDto.targetContentId,
      reorderDto.position,
      user,
    );
  }

  @Patch(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Update content by ID",
    description:
      "Updates a specific content item. Only admins can update content.",
  })
  @ApiParam({
    name: "sectionId",
    type: String,
    description: "ID of the section containing the content",
  })
  @ApiParam({
    name: "id",
    type: String,
    description: "ID of the content to update",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Content updated successfully",
    type: ContentResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data or validation failed",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Content or section not found",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "User is not authenticated",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "User does not have required permissions",
  })
  async update(
    @Param("id") contentId: string,
    @Param("sectionId") sectionId: string,
    @Body(ZodValidationPipe) updateContentDto: UpdateContentDto,
    @CurrentUser() user: TUser,
  ): Promise<ContentResponseDto> {
    return await this.contentsService.update(
      contentId,
      sectionId,
      updateContentDto,
      user,
    );
  }

  @Delete(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: "Delete content by ID",
    description:
      "Deletes a specific content item. Only admins can delete content.",
  })
  @ApiParam({
    name: "sectionId",
    type: String,
    description: "ID of the section containing the content",
  })
  @ApiParam({
    name: "id",
    type: String,
    description: "ID of the content to delete",
  })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: "Content deleted successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Content or section not found",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "User is not authenticated",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "User does not have required permissions",
  })
  async remove(
    @Param("id") contentId: string,
    @Param("sectionId") sectionId: string,
    @CurrentUser() user: TUser,
  ): Promise<void> {
    await this.contentsService.remove(contentId, sectionId, user);
  }


  @Post(":id/publish")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Publish content",
    description:
      "Publishes a content item. Content must be valid and complete before publishing.",
  })
  @ApiParam({
    name: "sectionId",
    type: String,
    description: "ID of the section containing the content",
  })
  @ApiParam({
    name: "id",
    type: String,
    description: "ID of the content to publish",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Content published successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Content is not valid for publishing",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Content or section not found",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "User is not authenticated",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "User does not have required permissions",
  })
  async publish(
    @Param("id") contentId: string,
    @Param("sectionId") sectionId: string,
    @CurrentUser() user: TUser,
  ): Promise<void> {
    await this.contentsService.publish(contentId, sectionId, user);
  }

  @Post(":id/unpublish")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Unpublish content",
    description:
      "Unpublishes a content item, making it inaccessible to students.",
  })
  @ApiParam({
    name: "sectionId",
    type: String,
    description: "ID of the section containing the content",
  })
  @ApiParam({
    name: "id",
    type: String,
    description: "ID of the content to unpublish",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Content unpublished successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Content or section not found",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "User is not authenticated",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "User does not have required permissions",
  })
  async unpublish(
    @Param("id") contentId: string,
    @Param("sectionId") sectionId: string,
    @CurrentUser() user: TUser,
  ): Promise<void> {
    await this.contentsService.unpublish(contentId, sectionId, user);
  }
}
