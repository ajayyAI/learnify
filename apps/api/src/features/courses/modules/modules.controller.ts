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
  @ApiParam({ name: "courseId", type: String })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Module created successfully",
  })
  async create(
    @Param("courseId") courseId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: CreateModuleDto,
  ) {
    return await this.modulesService.create(courseId, userId, dto);
  }

  @Get()
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get all modules for a course (instructor view)" })
  @ApiParam({ name: "courseId", type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Modules retrieved successfully",
  })
  async findAll(
    @Param("courseId") courseId: string,
    @CurrentUser("id") userId: string,
  ) {
    return await this.modulesService.findAll(courseId, {
      instructorId: userId,
    });
  }

  @Get("public")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get all published modules for a course (public view)",
  })
  @ApiParam({ name: "courseId", type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Modules retrieved successfully",
  })
  async findAllPublic(@Param("courseId") courseId: string) {
    return await this.modulesService.findAll(courseId, { publishedOnly: true });
  }

  @Get(":id")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get a module by ID (instructor view)" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "id", type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Module retrieved successfully",
  })
  async findOne(
    @Param("id", ParseIntPipe) id: number,
    @Param("courseId") courseId: string,
    @CurrentUser("id") userId: string,
  ) {
    return await this.modulesService.findOne(id, courseId, {
      instructorId: userId,
    });
  }

  @Get("public/:id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get a published module by ID (public view)" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "id", type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Module retrieved successfully",
  })
  async findOnePublic(
    @Param("id", ParseIntPipe) id: number,
    @Param("courseId") courseId: string,
  ) {
    return await this.modulesService.findOne(id, courseId, {
      publishedOnly: true,
    });
  }

  @Patch(":id")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update a module" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "id", type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Module updated successfully",
  })
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Param("courseId") courseId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: UpdateModuleDto,
  ) {
    return await this.modulesService.update(id, courseId, userId, dto);
  }

  @Delete(":id")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Delete a module" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "id", type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Module deleted successfully",
  })
  async remove(
    @Param("id", ParseIntPipe) id: number,
    @Param("courseId") courseId: string,
    @CurrentUser("id") userId: string,
  ) {
    await this.modulesService.remove(id, courseId, userId);
  }

  @Post("reorder")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Reorder modules" })
  @ApiParam({ name: "courseId", type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Modules reordered successfully",
  })
  async reorder(
    @Param("courseId") courseId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: ReorderModuleDto,
  ) {
    return await this.modulesService.reorder(dto.moduleIds, courseId, userId);
  }

  @Post(":id/publish")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Publish a module" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "id", type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Module published successfully",
  })
  async publish(
    @Param("id", ParseIntPipe) id: number,
    @Param("courseId") courseId: string,
    @CurrentUser("id") userId: string,
  ) {
    return await this.modulesService.publish(id, courseId, userId);
  }

  @Post(":id/unpublish")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Unpublish a module" })
  @ApiParam({ name: "courseId", type: String })
  @ApiParam({ name: "id", type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Module unpublished successfully",
  })
  async unpublish(
    @Param("id", ParseIntPipe) id: number,
    @Param("courseId") courseId: string,
    @CurrentUser("id") userId: string,
  ) {
    return await this.modulesService.unpublish(id, courseId, userId);
  }
}
