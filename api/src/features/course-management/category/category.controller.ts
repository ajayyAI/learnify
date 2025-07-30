import { Roles } from '@/core/decorators';
import {
  Controller,
  DefaultValuePipe,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseBoolPipe,
  Query,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Public } from '@thallesp/nestjs-better-auth';
import { CategoryService } from './category.service';
import { CategoryQueryDto } from './dto/category-query.dto';

@ApiTags('categories')
@Controller({
  path: 'categories',
  version: '1',
})
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get paginated list of categories' })
  @ApiQuery({
    name: 'skip',
    required: false,
    type: Number,
    description: 'Number of items to skip for pagination',
    example: 0,
  })
  @ApiQuery({
    name: 'take',
    required: false,
    type: Number,
    description: 'Number of items to take for pagination',
    example: 10,
  })
  @ApiQuery({
    name: 'orderByField',
    required: false,
    type: String,
    description: 'Field to order by',
    example: 'createdAt',
  })
  @ApiQuery({
    name: 'orderByDirection',
    required: false,
    enum: ['asc', 'desc'],
    description: 'Direction of ordering',
    example: 'desc',
  })
  @ApiQuery({
    name: 'parentId',
    required: false,
    type: String,
    description: 'Filter by parent ID (use null for root categories)',
  })
  @ApiQuery({
    name: 'includeChildren',
    required: false,
    type: Boolean,
    description: 'Include children in the response',
    example: false,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of categories',
  })
  async findAll(
    @Query(
      new ValidationPipe({
        transform: true,
        transformOptions: { enableImplicitConversion: true },
        forbidNonWhitelisted: false,
      }),
    )
    query: CategoryQueryDto,
  ) {
    return await this.categoryService.findAll(query);
  }

  @Get('flat')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get flat list of all categories' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Flat list of all categories',
  })
  async findAllFlat() {
    return await this.categoryService.findAllFlat();
  }

  @Get(':id')
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get category by ID' })
  @ApiParam({ name: 'id', description: 'Category ID' })
  @ApiQuery({
    name: 'includeRelations',
    required: false,
    type: Boolean,
    description: 'Include related data like parent, children, and courses',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Category details',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Category not found',
  })
  async findOne(
    @Param('id') id: string,
    @Query('includeRelations', new DefaultValuePipe(false), ParseBoolPipe)
    includeRelations: boolean,
  ) {
    return await this.categoryService.findOne(id, includeRelations);
  }

  @Get('slug/:slug')
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get category by slug' })
  @ApiParam({ name: 'slug', description: 'Category slug' })
  @ApiQuery({
    name: 'includeRelations',
    required: false,
    type: Boolean,
    description: 'Include related data like parent, children, and courses',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Category details',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Category not found',
  })
  async findBySlug(
    @Param('slug') slug: string,
    @Query('includeRelations', new DefaultValuePipe(false), ParseBoolPipe)
    includeRelations: boolean,
  ) {
    return await this.categoryService.findBySlug(slug, includeRelations);
  }
}
