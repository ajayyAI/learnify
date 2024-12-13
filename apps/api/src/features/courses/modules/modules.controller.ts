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
import { CreateModuleDto } from "./dto/create-module.dto";
import { ReorderModuleDto } from "./dto/reorder-module.dto";
import { UpdateModuleDto } from "./dto/update-module.dto";
import { ModulesService } from "./modules.service";

@ApiTags("Course Modules")
@ApiBearerAuth("access-token")
@Controller({
  path: "courses/:courseId/modules",
  version: "1",
})
export class ModulesController {
  constructor(private readonly modulesService: ModulesService) {}

  @Post()
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a new module" })
  @ApiParam({ name: "courseId", type: "string" })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Module created successfully",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      "User does not have permission to create modules in this course",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Course not found",
  })
  async create(
    @Param("courseId") courseId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: CreateModuleDto,
  ) {
    return await this.modulesService.create(courseId, userId, dto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get all modules for a course" })
  @ApiParam({ name: "courseId", type: "string" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Modules retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Course not found",
  })
  async findAll(@Param("courseId") courseId: string) {
    return await this.modulesService.findAll(courseId);
  }

  @Get(":moduleId")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get a specific module" })
  @ApiParam({ name: "courseId", type: "string" })
  @ApiParam({ name: "moduleId", type: "number" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Module retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Module not found",
  })
  async findOne(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
  ) {
    return await this.modulesService.findOne(moduleId, courseId);
  }

  @Patch(":moduleId")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update a module" })
  @ApiParam({ name: "courseId", type: "string" })
  @ApiParam({ name: "moduleId", type: "number" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Module updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      "User does not have permission to update modules in this course",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Module not found",
  })
  async update(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @CurrentUser("id") userId: string,
    @Body() dto: UpdateModuleDto,
  ) {
    return await this.modulesService.update(moduleId, courseId, userId, dto);
  }

  @Delete(":moduleId")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a module" })
  @ApiParam({ name: "courseId", type: "string" })
  @ApiParam({ name: "moduleId", type: "number" })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: "Module deleted successfully",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      "User does not have permission to delete modules in this course",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Module not found",
  })
  async remove(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @CurrentUser("id") userId: string,
  ) {
    await this.modulesService.remove(moduleId, courseId, userId);
  }

  @Post("reorder")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Reorder modules" })
  @ApiParam({ name: "courseId", type: "string" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Modules reordered successfully",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      "User does not have permission to reorder modules in this course",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Course not found",
  })
  async reorder(
    @Param("courseId") courseId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: ReorderModuleDto,
  ) {
    return await this.modulesService.reorder(dto.moduleIds, courseId, userId);
  }

  @Patch(":moduleId/publish")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Publish a module" })
  @ApiParam({ name: "courseId", type: "string" })
  @ApiParam({ name: "moduleId", type: "number" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Module published successfully",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      "User does not have permission to publish modules in this course",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Module not found",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Cannot publish module with unpublished chapters",
  })
  async publish(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @CurrentUser("id") userId: string,
  ) {
    return await this.modulesService.publish(moduleId, courseId, userId);
  }

  @Patch(":moduleId/unpublish")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Unpublish a module" })
  @ApiParam({ name: "courseId", type: "string" })
  @ApiParam({ name: "moduleId", type: "number" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Module unpublished successfully",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      "User does not have permission to unpublish modules in this course",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Module not found",
  })
  async unpublish(
    @Param("courseId") courseId: string,
    @Param("moduleId", ParseIntPipe) moduleId: number,
    @CurrentUser("id") userId: string,
  ) {
    return await this.modulesService.unpublish(moduleId, courseId, userId);
  }
}
