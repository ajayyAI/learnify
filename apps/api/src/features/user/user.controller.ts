import { CurrentUser, Roles } from "@/core/decorators";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Query,
  ValidationPipe,
} from "@nestjs/common";
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import type { User as UserType } from "@learnify/types";
import { SearchUserDto } from "./dto/search-user.dto";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { UserService } from "./user.service";

/**
 * Controller for handling user-related requests
 */
@ApiTags("users")
@Controller({
  path: "users",
  version: "1",
})
export class UserController {
  constructor(private readonly userService: UserService) {}

  /**
   * Search users by name or email (admin only)
   */
  @Get()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Search users by name or email" })
  @ApiQuery({
    name: "q",
    required: false,
    type: String,
    description: "Search query (min 2 chars)",
  })
  @ApiQuery({
    name: "skip",
    required: false,
    type: Number,
    description: "Number of records to skip",
    example: 0,
  })
  @ApiQuery({
    name: "take",
    required: false,
    type: Number,
    description: "Number of records to return",
    example: 10,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Array of users",
    type: [Object],
  })
  async search(
    @Query(
      new ValidationPipe({
        transform: true,
        transformOptions: { enableImplicitConversion: true },
        whitelist: true,
        forbidNonWhitelisted: false,
      }),
    )
    dto: SearchUserDto,
  ): Promise<UserType[]> {
    return await this.userService.search(dto);
  }

  /**
   * Get current user's profile
   */
  @Get("me")
  @Roles(UserRole.STUDENT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get current user's profile" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Current user's profile",
    type: Object,
  })
  async getMyProfile(@CurrentUser("id") userId: string): Promise<UserType> {
    return await this.userService.getMyProfile(userId);
  }

  /**
   * Update current user's profile
   */
  @Patch("me")
  @Roles(UserRole.STUDENT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update current user's profile" })
  @ApiBody({ type: UpdateProfileDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Updated user profile",
    type: Object,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data",
  })
  async updateProfile(
    @CurrentUser("id") userId: string,
    @Body() dto: UpdateProfileDto,
  ): Promise<UserType> {
    return await this.userService.updateProfile(userId, dto);
  }

  /**
   * Get a user by ID (admin only)
   */
  @Get(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get user by ID" })
  @ApiParam({
    name: "id",
    description: "User ID",
    type: String,
    format: "uuid",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "User profile",
    type: Object,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "User not found",
  })
  async getUserById(@Param("id") userId: string): Promise<UserType> {
    return await this.userService.getUserById(userId);
  }
}
