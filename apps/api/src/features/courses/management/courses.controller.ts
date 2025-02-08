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
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { ContentState, UserRole } from "@prisma/client";
import { Public } from "src/core/decorators/public.decorator";
import { Roles } from "src/core/decorators/roles.decorator";
import { CoursesService } from "./courses.service";
import {
  CourseIdDto,
  CreateCourseDto,
  UpdateCourseDto,
  UpdateInstructorDto,
  UpdateInstructorsArrayDto,
} from "./dto/course.dto";

@ApiTags("Courses")
@ApiBearerAuth("access-token")
@Controller({
  path: "courses",
  version: "1",
})
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Initialize a new course (Admin only)",
    description:
      "Creates a new course with basic details. Returns the course ID and slug for further updates.",
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Course initialized successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input or course creation failed",
  })
  async create(@Body() dto: CreateCourseDto) {
    return await this.coursesService.create(dto);
  }

  @Get()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get all courses (Admin only)" })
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
  @ApiQuery({ name: "status", required: false, enum: ContentState })
  @ApiQuery({ name: "categoryId", required: false, type: Number })
  async findAll(
    @Query("page") page = 1,
    @Query("limit") limit = 10,
    @Query("status") status?: ContentState,
    @Query("categoryId") categoryId?: number,
  ) {
    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const result = await this.coursesService.findAll({
      skip,
      take,
      status,
      categoryId: categoryId ? Number(categoryId) : undefined,
    });

    return {
      items: result.items,
      meta: {
        page: Number(page),
        limit: Number(limit),
        totalItems: result.meta.total,
      },
    };
  }

  @Public()
  @Get("public")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get all published courses for public view" })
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
  @ApiQuery({ name: "categoryId", required: false, type: Number })
  async findAllPublic(
    @Query("page") page = 1,
    @Query("limit") limit = 10,
    @Query("categoryId") categoryId?: number,
  ) {
    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const result = await this.coursesService.findAll({
      skip,
      take,
      status: ContentState.PUBLISHED,
      categoryId: categoryId ? Number(categoryId) : undefined,
    });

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
  @ApiOperation({ summary: "Get a course by ID (Admin only)" })
  @ApiParam({ name: "id", type: String, description: "The ID of the course" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course retrieved successfully",
  })
  async findOne(@Param() params: CourseIdDto) {
    return await this.coursesService.findOne(params.id);
  }

  @Public()
  @Get(":id/public")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get a published course by ID for public view" })
  @ApiParam({ name: "id", type: String, description: "The ID of the course" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course retrieved successfully",
  })
  async findOnePublic(@Param() params: CourseIdDto) {
    return await this.coursesService.findOnePublic(params.id);
  }

  @Patch(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update a course (Admin only)" })
  @ApiParam({ name: "id", type: String, description: "The ID of the course" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course updated successfully",
  })
  async update(@Param() params: CourseIdDto, @Body() dto: UpdateCourseDto) {
    return await this.coursesService.update(params.id, dto);
  }

  @Patch(":id/instructors")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update instructors for a course (Admin only)" })
  @ApiParam({ name: "id", type: String, description: "The ID of the course" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Instructors updated successfully",
  })
  async updateInstructors(
    @Param() params: CourseIdDto,
    @Body() dto: UpdateInstructorsArrayDto,
  ) {
    return await this.coursesService.updateInstructors(params.id, dto);
  }

  @Delete(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Delete a course (Admin only)" })
  @ApiParam({ name: "id", type: String, description: "The ID of the course" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course deleted successfully",
  })
  async remove(@Param() params: CourseIdDto) {
    return await this.coursesService.remove(params.id);
  }

  @Post(":id/publish")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Publish a course (Admin only)" })
  @ApiParam({ name: "id", type: String, description: "The ID of the course" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course published successfully",
  })
  async publish(@Param() params: CourseIdDto) {
    return await this.coursesService.publish(params.id);
  }

  @Post(":id/unpublish")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", type: String, description: "The ID of the course" })
  @ApiOperation({ summary: "Unpublish a course (Admin only)" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course unpublished successfully",
  })
  async unpublish(@Param() params: CourseIdDto) {
    return await this.coursesService.unpublish(params.id);
  }
}
