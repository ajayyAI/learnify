import { CurrentUser, Roles } from "@/core/decorators";
import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseBoolPipe,
  Patch,
  Post,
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
import { Enrollment, EnrollmentStatus, UserRole } from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import {
  CreateEnrollmentDto,
  EnrollmentQueryDto,
  StatusUpdateDto,
  UpdateEnrollmentDto,
} from "./dto";
import { EnrollmentWithCourseDto } from "./dto/enrollment-with-course.dto";
import { EnrollmentService } from "./enrollment.service";

/**
 * Controller for handling enrollment-related requests
 */
@ApiTags("enrollments")
@Controller({
  path: "enrollments",
  version: "1",
})
export class EnrollmentController {
  constructor(private readonly enrollmentService: EnrollmentService) {}

  /**
   * Create a new enrollment
   */
  @Post()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a new enrollment" })
  @ApiBody({ type: CreateEnrollmentDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Enrollment created successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data or user already enrolled",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "User or course not found",
  })
  async create(
    @Body() createEnrollmentDto: CreateEnrollmentDto,
  ): Promise<Enrollment> {
    return await this.enrollmentService.create(createEnrollmentDto);
  }

  /**
   * Get current user's enrollments with course details
   * Optimized endpoint that uses the current user from the session
   */
  @Get("my-enrollments")
  @Roles(UserRole.STUDENT, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get current user's enrollments with course details",
    description:
      "Returns a paginated list of the current user's enrollments with course details",
  })
  @ApiQuery({
    name: "skip",
    required: false,
    type: Number,
    description: "Number of items to skip for pagination",
    example: 0,
  })
  @ApiQuery({
    name: "take",
    required: false,
    type: Number,
    description: "Number of items to take for pagination",
    example: 10,
  })
  @ApiQuery({
    name: "orderByField",
    required: false,
    enum: ["enrolledAt", "lastAccessedAt", "progressPercentage", "updatedAt"],
    description: "Field to order enrollments by",
    example: "lastAccessedAt",
  })
  @ApiQuery({
    name: "orderByDirection",
    required: false,
    enum: ["asc", "desc"],
    description: "Direction of ordering",
    example: "desc",
  })
  @ApiQuery({
    name: "status",
    required: false,
    enum: EnrollmentStatus,
    description: "Filter by enrollment status",
    example: "ACTIVE",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "List of current user's enrollments with course details",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "Unauthorized",
  })
  async findMyEnrollmentsWithCourseDetails(
    @Query() query: EnrollmentQueryDto,
    @CurrentUser() user: { id: string; role: UserRole },
  ): Promise<PaginatedResponse<EnrollmentWithCourseDto>> {
    return await this.enrollmentService.findUserEnrollmentsWithCourseDetails(
      user.id,
      query,
    );
  }

  /**
   * Get all enrollments with pagination and filtering
   */
  @Get()
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get paginated list of enrollments" })
  @ApiQuery({
    name: "skip",
    required: false,
    type: Number,
    description: "Number of items to skip for pagination",
    example: 0,
  })
  @ApiQuery({
    name: "take",
    required: false,
    type: Number,
    description: "Number of items to take for pagination",
    example: 10,
  })
  @ApiQuery({
    name: "orderByField",
    required: false,
    type: String,
    description: "Field to order by (e.g., 'enrolledAt', 'progressPercentage')",
    example: "enrolledAt",
  })
  @ApiQuery({
    name: "orderByDirection",
    required: false,
    type: String,
    enum: ["asc", "desc"],
    description: "Direction of ordering",
    example: "desc",
  })
  @ApiQuery({
    name: "userId",
    required: false,
    type: String,
    description: "Filter by user ID",
  })
  @ApiQuery({
    name: "courseId",
    required: false,
    type: String,
    description: "Filter by course ID",
  })
  @ApiQuery({
    name: "status",
    required: false,
    type: String,
    enum: Object.values(EnrollmentStatus),
    description: "Filter by enrollment status",
    example: "ACTIVE",
  })
  @ApiQuery({
    name: "includeCertificate",
    required: false,
    type: Boolean,
    description: "Include certificate data in the response",
    example: false,
  })
  @ApiResponse({ status: HttpStatus.OK, description: "List of enrollments" })
  async findAll(
    @Query(
      new ValidationPipe({
        transform: true,
        transformOptions: { enableImplicitConversion: true },
        forbidNonWhitelisted: false,
      }),
    )
    query: EnrollmentQueryDto,
  ): Promise<PaginatedResponse<Enrollment>> {
    return await this.enrollmentService.findAll(query);
  }

  /**
   * Get a specific enrollment by ID
   */
  @Get(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get enrollment by ID" })
  @ApiParam({ name: "id", description: "Enrollment ID" })
  @ApiQuery({
    name: "includeCertificate",
    required: false,
    type: Boolean,
    description: "Include certificate data",
    example: false,
  })
  @ApiResponse({ status: HttpStatus.OK, description: "Enrollment details" })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Enrollment not found",
  })
  async findOne(
    @Param("id") id: string,
    @Query("includeCertificate", new DefaultValuePipe(false), ParseBoolPipe)
    includeCertificate: boolean,
  ): Promise<Enrollment> {
    return await this.enrollmentService.findOne(id, includeCertificate);
  }

  /**
   * Get enrollment by user ID and course ID
   */
  @Get("user/:userId/course/:courseId")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get enrollment by user and course" })
  @ApiParam({ name: "userId", description: "User ID" })
  @ApiParam({ name: "courseId", description: "Course ID" })
  @ApiQuery({
    name: "includeCertificate",
    required: false,
    type: Boolean,
    description: "Include certificate data",
    example: false,
  })
  @ApiResponse({ status: HttpStatus.OK, description: "Enrollment details" })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Enrollment not found",
  })
  async findByUserAndCourse(
    @Param("userId") userId: string,
    @Param("courseId") courseId: string,
    @Query("includeCertificate", new DefaultValuePipe(false), ParseBoolPipe)
    includeCertificate: boolean,
    @CurrentUser() user: { id: string; role: UserRole },
  ): Promise<Enrollment> {
    const requestedUserId =
      user.role !== UserRole.ADMIN && user.id !== userId ? user.id : userId;

    return await this.enrollmentService.findByUserAndCourse(
      requestedUserId,
      courseId,
      includeCertificate,
    );
  }

  /**
   * Update an enrollment
   */
  @Patch(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update an enrollment" })
  @ApiParam({ name: "id", description: "Enrollment ID" })
  @ApiBody({ type: UpdateEnrollmentDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Enrollment updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Enrollment not found",
  })
  async update(
    @Param("id") id: string,
    @Body() updateEnrollmentDto: UpdateEnrollmentDto,
  ): Promise<Enrollment> {
    return await this.enrollmentService.update(id, updateEnrollmentDto);
  }

  /**
   * Update enrollment status
   */
  @Patch(":id/status")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update enrollment status" })
  @ApiParam({ name: "id", description: "Enrollment ID" })
  @ApiBody({ type: StatusUpdateDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Enrollment status updated successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Enrollment not found",
  })
  async updateStatus(
    @Param("id") id: string,
    @Body() statusUpdateDto: StatusUpdateDto,
  ): Promise<Enrollment> {
    return await this.enrollmentService.updateStatus(
      id,
      statusUpdateDto.status,
    );
  }

  /**
   * Delete an enrollment
   */
  @Delete(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Delete an enrollment" })
  @ApiParam({ name: "id", description: "Enrollment ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Enrollment deleted successfully",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Enrollment not found",
  })
  async remove(@Param("id") id: string): Promise<Enrollment> {
    return await this.enrollmentService.remove(id);
  }
}
