import { Roles } from "@/core/decorators";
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
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { CategoryService } from "./category.service";
import { CategoryQueryDto } from "./dto/category-query.dto";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";

@ApiTags("categories")
@Controller({
  path: "categories",
  version: "1",
})
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Create a new category" })
  @ApiBody({ type: CreateCategoryDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Category created successfully",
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
  async create(@Body() createCategoryDto: CreateCategoryDto) {
    return await this.categoryService.create(createCategoryDto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get paginated list of categories" })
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
    name: "orderBy.field",
    required: false,
    type: String,
    description: "Field to order by",
  })
  @ApiQuery({
    name: "orderBy.direction",
    required: false,
    enum: ["asc", "desc"],
    description: "Direction of ordering",
  })
  @ApiQuery({
    name: "parentId",
    required: false,
    type: String,
    description: "Filter by parent ID (use null for root categories)",
  })
  @ApiQuery({
    name: "includeChildren",
    required: false,
    type: Boolean,
    description: "Include children in the response",
    example: false,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "List of categories",
  })
  async findAll(
    @Query(new ValidationPipe({ transform: true })) query: CategoryQueryDto,
  ) {
    return await this.categoryService.findAll(query);
  }

  @Get("flat")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get flat list of all categories" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Flat list of all categories",
  })
  async findAllFlat() {
    return await this.categoryService.findAllFlat();
  }

  @Get("hierarchy")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get hierarchical tree of categories" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Hierarchical tree of categories",
  })
  async getHierarchy() {
    return await this.categoryService.getHierarchy();
  }

  @Get(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get category by ID" })
  @ApiParam({ name: "id", description: "Category ID" })
  @ApiQuery({
    name: "includeRelations",
    required: false,
    type: Boolean,
    description: "Include related data like parent, children, and courses",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Category details",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Category not found",
  })
  async findOne(
    @Param("id") id: string,
    @Query("includeRelations", new DefaultValuePipe(false), ParseBoolPipe)
    includeRelations: boolean,
  ) {
    return await this.categoryService.findOne(id, includeRelations);
  }

  @Get("slug/:slug")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get category by slug" })
  @ApiParam({ name: "slug", description: "Category slug" })
  @ApiQuery({
    name: "includeRelations",
    required: false,
    type: Boolean,
    description: "Include related data like parent, children, and courses",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Category details",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Category not found",
  })
  async findBySlug(
    @Param("slug") slug: string,
    @Query("includeRelations", new DefaultValuePipe(false), ParseBoolPipe)
    includeRelations: boolean,
  ) {
    return await this.categoryService.findBySlug(slug, includeRelations);
  }

  @Patch(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Update a category" })
  @ApiParam({ name: "id", description: "Category ID" })
  @ApiBody({ type: UpdateCategoryDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Category updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Category not found",
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Forbidden resource",
  })
  async update(
    @Param("id") id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return await this.categoryService.update(id, updateCategoryDto);
  }

  @Delete(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Delete a category" })
  @ApiParam({ name: "id", description: "Category ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Category deleted successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Category not found",
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "Forbidden resource",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Cannot delete category with children or courses",
  })
  async remove(@Param("id") id: string) {
    return await this.categoryService.remove(id);
  }
}
