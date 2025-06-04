import { CurrentUser, Public, Roles } from '@/core/decorators';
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
  Query,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { ChapterService } from './chapter.service';
import {
  ChapterQueryDto,
  CreateChapterDto,
  ReorderChapterDto,
  UpdateChapterDto,
} from './dto';

/**
 * Controller for managing course chapters
 */
@ApiTags('chapters')
@Controller({
  path: 'chapters',
  version: '1',
})
export class ChapterController {
  constructor(private readonly chapterService: ChapterService) {}

  /**
   * Create a new chapter
   */
  @Post()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new chapter' })
  @ApiBody({ type: CreateChapterDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Chapter created successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden resource',
  })
  async create(@Body() createChapterDto: CreateChapterDto) {
    return await this.chapterService.create(createChapterDto);
  }

  /**
   * Get paginated list of chapters
   */
  @Get()
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get paginated list of chapters' })
  @ApiQuery({
    name: 'skip',
    required: false,
    type: Number,
    description: 'Number of items to skip',
    example: 0,
  })
  @ApiQuery({
    name: 'take',
    required: false,
    type: Number,
    description: 'Number of items to take',
    example: 10,
  })
  @ApiQuery({
    name: 'orderByField',
    required: false,
    type: String,
    description: 'Field to order by',
    example: 'displayOrder',
  })
  @ApiQuery({
    name: 'orderByDirection',
    required: false,
    enum: ['asc', 'desc'],
    description: 'Order direction',
    example: 'desc',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    type: String,
    description: 'Filter by course ID',
  })
  @ApiQuery({
    name: 'includeLessons',
    required: false,
    type: Boolean,
    description: 'Include lessons',
    example: false,
  })
  @ApiResponse({ status: HttpStatus.OK, description: 'List of chapters' })
  async findAll(
    @Query(
      new ValidationPipe({
        transform: true,
        transformOptions: { enableImplicitConversion: true },
        forbidNonWhitelisted: false,
      }),
    )
    query: ChapterQueryDto,
    @CurrentUser() user: { role: UserRole },
  ) {
    const onlyPublished = !user || user.role !== UserRole.ADMIN;
    return await this.chapterService.findAll(query, onlyPublished);
  }

  /**
   * Get chapter by ID
   */
  @Get(':id')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get chapter by ID' })
  @ApiParam({ name: 'id', description: 'Chapter ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Chapter details' })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Chapter not found',
  })
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: { role: UserRole },
  ) {
    const onlyPublished = !user || user.role !== UserRole.ADMIN;
    return await this.chapterService.findOne(id, onlyPublished);
  }

  /**
   * Update a chapter
   */
  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update a chapter' })
  @ApiParam({ name: 'id', description: 'Chapter ID' })
  @ApiBody({ type: UpdateChapterDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Chapter updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Chapter not found',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden resource',
  })
  async update(
    @Param('id') id: string,
    @Body() updateChapterDto: UpdateChapterDto,
  ) {
    return await this.chapterService.update(id, updateChapterDto);
  }

  /**
   * Delete a chapter
   */
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a chapter' })
  @ApiParam({ name: 'id', description: 'Chapter ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Chapter deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Chapter not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Cannot delete chapter with lessons',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden resource',
  })
  async remove(@Param('id') id: string) {
    return await this.chapterService.remove(id);
  }

  /**
   * Reorder chapters to new positions
   * More efficient than reordering all chapters when only one needs to be moved
   */
  @Post('reorder')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reorder a chapter to a new position',
    description:
      'More efficient than reordering all chapters when only one needs to be moved',
  })
  @ApiBody({ type: ReorderChapterDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Chapter reordered successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course or chapter not found',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Forbidden resource',
  })
  async reorderChapter(@Body() reorderChapterDto: ReorderChapterDto) {
    return await this.chapterService.reorderChapter(reorderChapterDto);
  }
}
