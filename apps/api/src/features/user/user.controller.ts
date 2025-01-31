import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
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
import { SearchUsersDto } from "./dto/search-users.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { TUserSearchResponse } from "./types/user-search.types";
import { UserService } from "./user.service";

@ApiTags("Users")
@ApiBearerAuth("access-token")
@Controller({
  path: "users",
  version: "1",
})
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

  @Get()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get all users with pagination and filtering" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Users retrieved successfully",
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
  @ApiQuery({
    name: "role",
    required: false,
    enum: UserRole,
    description: "Filter users by role",
  })
  @ApiQuery({
    name: "search",
    required: false,
    type: String,
    description: "Search users by name or email",
  })
  async findAll(
    @Query("page") page = 1,
    @Query("limit") limit = 10,
    @Query("role") role?: UserRole,
    @Query("search") search?: string,
  ) {
    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);
    const result = await this.userService.findAll({ skip, take, role, search });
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
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get user by ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "User retrieved successfully",
  })
  async findOne(@Param("id") id: string) {
    return await this.userService.findById(id);
  }

  @Patch(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update user" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "User updated successfully",
  })
  async update(@Param("id") id: string, @Body() updateUserDto: UpdateUserDto) {
    return await this.userService.update(id, updateUserDto);
  }
}
