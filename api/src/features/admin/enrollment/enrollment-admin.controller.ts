import { AdminOnly } from '@/core/decorators';
import { PaginatedResponse } from '@/core/types';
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
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Enrollment, EnrollmentStatus } from '@prisma/client';
import {
  CreateEnrollmentDto,
  EnrollmentQueryDto,
  StatusUpdateDto,
  UpdateEnrollmentDto,
} from './dto';
import { EnrollmentAdminService } from './enrollment.admin.service';

/**
 * Admin controller for handling enrollment-related requests
 */
@ApiTags('Admin - Enrollments')
@AdminOnly()
@Controller({ path: 'admin/enrollments', version: '1' })
export class EnrollmentAdminController {
  constructor(private readonly enrollmentService: EnrollmentAdminService) {}

  /**
   * Create a new enrollment
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new enrollment (Admin only)' })
  @ApiBody({ type: CreateEnrollmentDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Enrollment created successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data or user already enrolled',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'User or course not found',
  })
  async create(
    @Body() createEnrollmentDto: CreateEnrollmentDto,
  ): Promise<Enrollment> {
    return await this.enrollmentService.create(createEnrollmentDto);
  }

  /**
   * Get all enrollments with pagination and filtering
   */
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get paginated list of enrollments (Admin only)' })
  @ApiQuery({
    name: 'skip',
    required: false,
    type: Number,
    description: 'Number of items to skip for pagination',
    example: 0,
  })
  @ApiQuery({
    name: 'take',
    required: false,
    type: Number,
    description: 'Number of items to take for pagination',
    example: 10,
  })
  @ApiQuery({
    name: 'orderByField',
    required: false,
    type: String,
    description: "Field to order by (e.g., 'enrolledAt', 'progressPercentage')",
    example: 'enrolledAt',
  })
  @ApiQuery({
    name: 'orderByDirection',
    required: false,
    type: String,
    enum: ['asc', 'desc'],
    description: 'Direction of ordering',
    example: 'desc',
  })
  @ApiQuery({
    name: 'userId',
    required: false,
    type: String,
    description: 'Filter by user ID',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    type: String,
    description: 'Filter by course ID',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    type: String,
    enum: Object.values(EnrollmentStatus),
    description: 'Filter by enrollment status',
    example: 'ACTIVE',
  })
  @ApiQuery({
    name: 'includeCertificate',
    required: false,
    type: Boolean,
    description: 'Include certificate data in the response',
    example: false,
  })
  @ApiResponse({ status: HttpStatus.OK, description: 'List of enrollments' })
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
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get enrollment by ID (Admin only)' })
  @ApiParam({ name: 'id', description: 'Enrollment ID' })
  @ApiQuery({
    name: 'includeCertificate',
    required: false,
    type: Boolean,
    description: 'Include certificate data',
    example: false,
  })
  @ApiResponse({ status: HttpStatus.OK, description: 'Enrollment details' })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Enrollment not found',
  })
  async findOne(
    @Param('id') id: string,
    @Query('includeCertificate', new DefaultValuePipe(false), ParseBoolPipe)
    includeCertificate: boolean,
  ): Promise<Enrollment> {
    return await this.enrollmentService.findOne(id, includeCertificate);
  }

  /**
   * Update an enrollment
   */
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update an enrollment (Admin only)' })
  @ApiParam({ name: 'id', description: 'Enrollment ID' })
  @ApiBody({ type: UpdateEnrollmentDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Enrollment updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Enrollment not found',
  })
  async update(
    @Param('id') id: string,
    @Body() updateEnrollmentDto: UpdateEnrollmentDto,
  ): Promise<Enrollment> {
    return await this.enrollmentService.update(id, updateEnrollmentDto);
  }

  /**
   * Update enrollment status
   */
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update enrollment status (Admin only)' })
  @ApiParam({ name: 'id', description: 'Enrollment ID' })
  @ApiBody({ type: StatusUpdateDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Enrollment status updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Enrollment not found',
  })
  async updateStatus(
    @Param('id') id: string,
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
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete an enrollment (Admin only)' })
  @ApiParam({ name: 'id', description: 'Enrollment ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Enrollment deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Enrollment not found',
  })
  async remove(@Param('id') id: string): Promise<Enrollment> {
    return await this.enrollmentService.remove(id);
  }
}
