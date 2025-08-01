import { AdminOnly } from '@/core/decorators';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ZodValidationPipe } from 'nestjs-zod';
import { UpdateReviewVisibilityDto } from './dto';
import { ReviewAdminService } from './review-admin.service';

@ApiTags('Admin - Reviews')
@AdminOnly()
@Controller({ path: 'admin/reviews', version: '1' })
export class ReviewAdminController {
  constructor(private readonly reviewAdminService: ReviewAdminService) {}

  /**
   * Get all reviews for admin dashboard
   */
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get all reviews for admin dashboard' })
  @ApiQuery({
    name: 'skip',
    required: false,
    type: String,
    description: 'Number of records to skip',
    example: '0',
  })
  @ApiQuery({
    name: 'take',
    required: false,
    type: String,
    description: 'Number of records to return',
    example: '10',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    type: String,
    description: 'Filter by course ID',
  })
  @ApiQuery({
    name: 'isVisible',
    required: false,
    type: String,
    description: 'Filter by visibility status (true/false)',
    enum: ['true', 'false'],
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Paginated list of reviews',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Administrator privileges required',
  })
  async getAllReviews(
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Query('courseId') courseId?: string,
    @Query('isVisible') isVisible?: string,
  ) {
    // Convert string query parameters to appropriate types
    const skipNum = skip ? Number(skip) : 0;
    const takeNum = take ? Number(take) : 10;
    const isVisibleBool =
      isVisible !== undefined ? isVisible === 'true' : undefined;

    return await this.reviewAdminService.getAllReviews(
      skipNum,
      takeNum,
      courseId,
      isVisibleBool,
    );
  }

  /**
   * Get review by ID
   */
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get review by ID' })
  @ApiParam({
    name: 'id',
    description: 'Review ID',
    type: String,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Review details',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Review not found',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Administrator privileges required',
  })
  async getReviewById(@Param('id') reviewId: string) {
    return await this.reviewAdminService.getReviewById(reviewId);
  }

  /**
   * Update review visibility
   */
  @Patch(':id/visibility')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update review visibility' })
  @ApiParam({
    name: 'id',
    description: 'Review ID',
    type: String,
  })
  @ApiBody({ type: UpdateReviewVisibilityDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Review visibility updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Review not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Administrator privileges required',
  })
  async updateReviewVisibility(
    @Param('id') reviewId: string,
    @Body(ZodValidationPipe) dto: UpdateReviewVisibilityDto,
  ) {
    return await this.reviewAdminService.updateReviewVisibility(reviewId, dto);
  }

  /**
   * Delete review (admin only)
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete review (admin only)' })
  @ApiParam({
    name: 'id',
    description: 'Review ID',
    type: String,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Review deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Review not found',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Administrator privileges required',
  })
  async deleteReview(@Param('id') reviewId: string) {
    return await this.reviewAdminService.deleteReview(reviewId);
  }

  /**
   * Get review statistics
   */
  @Get('stats/overview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get review statistics overview' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Review statistics',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Administrator privileges required',
  })
  async getReviewStatistics() {
    return await this.reviewAdminService.getReviewStatistics();
  }
}
