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
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { Roles } from "src/core/decorators/roles.decorator";
import { CategoriesService } from "./categories.service";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";

@ApiTags("Course Categories")
@ApiBearerAuth("access-token")
@Controller({
  path: "categories",
  version: "1",
})
export class CategoriesController {
  constructor(private readonly categoryService: CategoriesService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a new course category" })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Category created successfully",
  })
  async create(@Body() dto: CreateCategoryDto) {
    return await this.categoryService.create(dto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get all course categories" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Categories retrieved successfully",
  })
    @ApiQuery({
    name: "page",
    required: false,
    type: Number,
    description: "Page number (starts from 1)",
  })
  @ApiQuery({
    name: "limit",
    required: false,
    type: Number,
    description: "Number of items per page",
  })
  async findAll(@Query("page") page = 1, @Query("limit") limit = 10) {
    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);
    const result = await this.categoryService.findAll({ skip, take });
     return {
      items: result.items,
      meta: {
        page: Number(page),
        limit: Number(limit),
        totalItems: result.meta.total,
      },
    };
  }

  @Get(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get a course category by ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Category retrieved successfully",
  })
  async findOne(@Param("id", ParseIntPipe) id: number) {
    return await this.categoryService.findOne(id);
  }

  @Patch(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update a course category" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Category updated successfully",
  })
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateCategoryDto,
  ) {
    return await this.categoryService.update(id, dto);
  }

  @Delete(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Delete a course category" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Category deleted successfully",
  })
  async remove(@Param("id", ParseIntPipe) id: number) {
    return await this.categoryService.remove(id);
  }
}
