import { AdminOnly } from '@/core/decorators';
import type { User as UserType } from '@/core/types';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SearchUserDto } from './dto/search-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserAdminService } from './user.admin.service';

@ApiTags('Admin - Users')
@AdminOnly()
@Controller({ path: 'admin/users', version: '1' })
export class UserAdminController {
  constructor(private readonly userAdminService: UserAdminService) {}

  /**
   * Get all users for admin dashboard
   */
  @Get('all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get all users for admin dashboard' })
  @ApiQuery({
    name: 'skip',
    required: false,
    type: Number,
    description: 'Number of records to skip',
    example: 0,
  })
  @ApiQuery({
    name: 'take',
    required: false,
    type: Number,
    description: 'Number of records to return',
    example: 10,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Paginated array of users',
    type: Object,
  })
  async getAllUsers(
    @Query('skip') skip?: number,
    @Query('take') take?: number,
  ) {
    return await this.userAdminService.getAllUsers(
      skip ? Number(skip) : undefined,
      take ? Number(take) : undefined,
    );
  }

  /**
   * Search users by name or email
   */
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Search users by name or email' })
  @ApiQuery({
    name: 'q',
    required: false,
    type: String,
    description: 'Search query (min 1 char)',
  })
  @ApiQuery({
    name: 'skip',
    required: false,
    type: Number,
    description: 'Number of records to skip',
    example: 0,
  })
  @ApiQuery({
    name: 'take',
    required: false,
    type: Number,
    description: 'Number of records to return',
    example: 10,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Array of users',
    type: [Object],
  })
  async search(@Query() dto: SearchUserDto): Promise<Partial<UserType>[]> {
    return await this.userAdminService.search(dto);
  }

  /**
   * Get user by ID
   */
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiParam({
    name: 'id',
    description: 'User ID',
    type: String,
    format: 'uuid',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User profile',
    type: Object,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'User not found',
  })
  async getUserById(@Param('id') userId: string): Promise<UserType> {
    return await this.userAdminService.getUserById(userId);
  }

  /**
   * Update user by ID
   */
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update user by ID' })
  @ApiParam({
    name: 'id',
    description: 'User ID',
    type: String,
    format: 'uuid',
  })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Updated user profile',
    type: Object,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'User not found',
  })
  async updateUser(
    @Param('id') userId: string,
    @Body() dto: UpdateUserDto,
  ): Promise<UserType> {
    return await this.userAdminService.updateUser(userId, dto);
  }
}
