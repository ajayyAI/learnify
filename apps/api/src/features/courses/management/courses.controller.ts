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
import { CourseStatus, UserRole } from "@prisma/client";
import { CurrentUser } from "src/core/decorators/current-user.decorator";
import { Roles } from "src/core/decorators/roles.decorator";
import { CoursesService } from "./courses.service";
import { CourseIdDto } from "./dto/course-id.dto";
import { CreateCourseDto } from "./dto/create-course.dto";
import { UpdateCourseDto } from "./dto/update-course.dto";

@ApiTags("Courses")
@ApiBearerAuth("access-token")
@Controller({
  path: "courses",
  version: "1",
})
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Post()
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a new course" })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Course created successfully",
  })
  async create(
    @CurrentUser("id") instructorId: string,
    @Body() dto: CreateCourseDto,
  ) {
    return await this.coursesService.create(instructorId, dto);
  }

  @Get()
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get all courses for instructor" })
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
  @ApiQuery({ name: "status", required: false, enum: CourseStatus })
  @ApiQuery({ name: "categoryId", required: false, type: Number })
  async findAllInstructor(
    @CurrentUser("id") instructorId: string,
    @Query("page") page = 1,
    @Query("limit") limit = 10,
    @Query("status") status?: CourseStatus,
    @Query("categoryId") categoryId?: number,
  ) {
    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const result = await this.coursesService.findAll({
      skip,
      take,
      status,
      categoryId: categoryId ? Number(categoryId) : undefined,
      instructorId,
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
      status: CourseStatus.PUBLISHED,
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
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get a course by ID for instructor" })
  @ApiParam({ name: "id", type: String, description: "The ID of the course" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course retrieved successfully",
  })
  async findOne(
    @Param() params: CourseIdDto,
    @CurrentUser("id") instructorId: string,
  ) {
    return await this.coursesService.findOne(params.id, { instructorId });
  }

  @Get("public/:id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get a published course by ID" })
  @ApiParam({ name: "id", type: String, description: "The ID of the course" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course retrieved successfully",
  })
  async findOnePublic(@Param() params: CourseIdDto) {
    return await this.coursesService.findOne(params.id, {
      status: CourseStatus.PUBLISHED,
    });
  }

  @Patch(":id")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update a course" })
  @ApiParam({ name: "id", type: String, description: "The ID of the course" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course updated successfully",
  })
  async update(
    @Param() params: CourseIdDto,
    @CurrentUser("id") instructorId: string,
    @Body() dto: UpdateCourseDto,
  ) {
    return await this.coursesService.update(params.id, instructorId, dto);
  }

  @Delete(":id")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Delete a course" })
  @ApiParam({ name: "id", type: String, description: "The ID of the course" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course deleted successfully",
  })
  async remove(
    @Param() params: CourseIdDto,
    @CurrentUser("id") instructorId: string,
  ) {
    return await this.coursesService.remove(params.id, instructorId);
  }

  @Post(":id/publish")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Publish a course" })
  @ApiParam({ name: "id", type: String, description: "The ID of the course" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course published successfully",
  })
  async publish(
    @Param() params: CourseIdDto,
    @CurrentUser("id") instructorId: string,
  ) {
    return await this.coursesService.publish(params.id, instructorId);
  }

  @Post(":id/unpublish")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: "id", type: String, description: "The ID of the course" })
  @ApiOperation({ summary: "Unpublish a course and set status to draft" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course unpublished successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Cannot unpublish course with active enrollments",
  })
  async unpublish(
    @Param() params: CourseIdDto,
    @CurrentUser("id") instructorId: string,
  ) {
    return await this.coursesService.unpublish(params.id, instructorId);
  }
}
