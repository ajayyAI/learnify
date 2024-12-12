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
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Module created successfully",
  })
  async create(
    @Param("courseId") courseId: string,
    @Body() dto: CreateModuleDto,
  ) {
    return await this.modulesService.create(courseId, dto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get all modules for a course" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Modules retrieved successfully",
  })
  async findAll(@Param("courseId") courseId: string) {
    return await this.modulesService.findAll(courseId);
  }

  @Get(":moduleId")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get a specific module" })
  @ApiParam({ name: "moduleId", type: "number" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Module retrieved successfully",
  })
  async findOne(
    @Param("moduleId") moduleId: number,
    @Param("courseId") courseId: string,
  ) {
    return await this.modulesService.findOne(Number(moduleId), courseId);
  }

  @Patch(":moduleId")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update a module" })
  @ApiParam({ name: "moduleId", type: "number" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Module updated successfully",
  })
  async update(
    @Param("moduleId") moduleId: number,
    @Param("courseId") courseId: string,
    @Body() dto: UpdateModuleDto,
  ) {
    return await this.modulesService.update(Number(moduleId), courseId, dto);
  }

  @Delete(":moduleId")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a module" })
  @ApiParam({ name: "moduleId", type: "number" })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: "Module deleted successfully",
  })
  async remove(
    @Param("moduleId") moduleId: number,
    @Param("courseId") courseId: string,
  ) {
    await this.modulesService.remove(Number(moduleId), courseId);
  }

  @Post("reorder")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Reorder modules" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Modules reordered successfully",
  })
  async reorder(
    @Param("courseId") courseId: string,
    @Body() dto: ReorderModuleDto,
  ) {
    return await this.modulesService.reorder(courseId, dto.moduleIds);
  }

  @Patch(":moduleId/publish")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Publish a module" })
  @ApiParam({ name: "moduleId", type: "number" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Module published successfully",
  })
  async publish(
    @Param("moduleId") moduleId: number,
    @Param("courseId") courseId: string,
  ) {
    return await this.modulesService.publish(Number(moduleId), courseId);
  }

  @Patch(":moduleId/unpublish")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Unpublish a module" })
  @ApiParam({ name: "moduleId", type: "number" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Module unpublished successfully",
  })
  async unpublish(
    @Param("moduleId") moduleId: number,
    @Param("courseId") courseId: string,
  ) {
    return await this.modulesService.unpublish(Number(moduleId), courseId);
  }
}
