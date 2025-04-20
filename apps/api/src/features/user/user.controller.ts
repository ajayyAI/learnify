import { Roles } from "@/core/decorators";
import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Query,
  ValidationPipe,
} from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { SearchUserDto } from "./dto/search-user.dto";
import { UserService } from "./user.service";

@ApiTags("users")
@Controller({ path: "users", version: "1" })
export class UserController {
  constructor(private readonly userService: UserService) {}

  /**
   * Search users by name or email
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
    description: "Records to skip",
    example: 0,
  })
  @ApiQuery({
    name: "take",
    required: false,
    type: Number,
    description: "Max records to return",
    example: 10,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Array of users",
    type: [Object],
  })
  async search(
    @Query(new ValidationPipe({ transform: true, forbidNonWhitelisted: true }))
    dto: SearchUserDto,
  ) {
    return await this.userService.search(dto);
  }
}
