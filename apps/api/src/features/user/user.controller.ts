import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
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

  @Get("instructors/search")
  @Roles(UserRole.ADMIN)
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
  async searchInstructors(
    @Query() dto: SearchUsersDto,
  ): Promise<TUserSearchResponse> {
    return await this.userService.searchInstructors(
      dto.query,
      dto.page,
      dto.limit,
    );
  }

  @Get(":userId/profile")
  @Roles(UserRole.ADMIN)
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
    return await this.userService.findById(userId);
  }
}
