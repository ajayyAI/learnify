import { CurrentUser, Roles } from '@/core/decorators';
import type { User as UserType } from '@/core/types';
import { AssetService } from '@/features/assets/services/asset.service';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import type { User } from '@prisma/client';
import { UserAvatarDto } from './dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UserService } from './user.service';

/**
 * Controller for handling user-related requests
 */
@ApiTags('users')
@Controller({
  path: 'users',
  version: '1',
})
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly assetService: AssetService,
  ) {}

  /**
   * Get current user's profile
   */
  @Get('me')
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get current user's profile" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Current user's profile",
    type: Object,
  })
  async getMyProfile(@CurrentUser('id') userId: string): Promise<UserType> {
    return await this.userService.getUserById(userId);
  }

  /**
   * Update current user's profile
   */
  @Patch('me')
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update current user's profile" })
  @ApiBody({ type: UpdateProfileDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Updated user profile',
    type: Object,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ): Promise<UserType> {
    return await this.userService.updateProfile(userId, dto);
  }

  /**
   * Create a user avatar asset and generate an upload URL.
   */
  @Post('profile/avatar')
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create user avatar asset' })
  @ApiBody({ type: UserAvatarDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Avatar asset created and upload URL generated',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  public async createUserAvatar(
    @Body() dto: UserAvatarDto,
    @CurrentUser() user: User,
  ) {
    if (dto.userId !== user.id) {
      throw new NotFoundException('User not found');
    }

    return await this.assetService.createUserAvatar({
      userId: dto.userId,
      fileName: dto.fileName,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.fileSizeBytes,
      altText: dto.altText,
      metadata: dto.metadata,
    });
  }
}
