import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  Query,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { Roles } from "src/core/decorators/roles.decorator";
import { SearchUsersDto } from "./dto/search-users.dto";
import { UpdateInstructorProfileDto } from "./dto/update-instructor.dto";
import { TUserSearchResponse } from "./types/user-search.types";
import { UserService } from "./user.service";

@ApiTags("Users")
@Controller({
  path: "users",
  version: "1",
})
@ApiBearerAuth("access-token")
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get("search")
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Search users by name or email" })
  @ApiQuery({
    name: "query",
    required: true,
    type: String,
    description: "Search query string to find users",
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
    description: "Number of items per page (max 50)",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Users found successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid search parameters",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "User is not authenticated",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "User does not have required permissions",
  })
  async searchUsers(
    @Query() dto: SearchUsersDto,
  ): Promise<TUserSearchResponse> {
    return await this.userService.searchUsers(dto.query, dto.page, dto.limit);
  }

  @Get(":userId/profile")
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get User profile" })
  @ApiParam({
    name: "userId",
    required: true,
    type: String,
    description: "The ID of the user to get profile for",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "User profile retrieved successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid user ID",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "User or User profile not found",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "User is not authenticated",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "User does not have required permissions",
  })
  async getUserProfile(@Param("userId") userId: string) {
    return await this.userService.getUserProfile(userId);
  }

  @Put(":userId/instructor-profile")
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update instructor profile" })
  @ApiParam({
    name: "userId",
    required: true,
    type: String,
    description: "The ID of the user to update",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Instructor profile updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "User is not authenticated",
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: "User does not have required permissions",
  })
  async updateUserProfile(
    @Param("userId") userId: string,
    @Body() dto: UpdateInstructorProfileDto,
  ) {
    return await this.userService.updateInstructorProfile(userId, dto);
  }
}
