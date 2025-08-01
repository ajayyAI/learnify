import { CurrentUser, Roles } from '@/core/decorators';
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
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Public } from '@thallesp/nestjs-better-auth';
import { ZodValidationPipe } from 'nestjs-zod';
import { CreateReviewDto, UpdateReviewDto } from './dto';
import { ReviewService } from './review.service';

@ApiTags('Reviews')
@Controller({ path: 'reviews', version: '1' })
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  /**
   * Create a new review
   */
  @Post()
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new course review' })
  @ApiBody({ type: CreateReviewDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Review created successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input or user already reviewed this course',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'User not enrolled in the course',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  async createReview(
    @Body(ZodValidationPipe) createReviewDto: CreateReviewDto,
    @CurrentUser() user: { id: string },
  ) {
    return await this.reviewService.createReview(user.id, createReviewDto);
  }

  /**
   * Update user's review
   */
  @Patch(':id')
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Update user's own review" })
  @ApiParam({
    name: 'id',
    description: 'Review ID',
    type: String,
  })
  @ApiBody({ type: UpdateReviewDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Review updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Review not found or permission denied',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  async updateReview(
    @Param('id') reviewId: string,
    @Body(ZodValidationPipe) updateReviewDto: UpdateReviewDto,
    @CurrentUser() user: { id: string },
  ) {
    return await this.reviewService.updateReview(
      reviewId,
      user.id,
      updateReviewDto,
    );
  }

  /**
   * Delete user's review
   */
  @Delete(':id')
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Delete user's own review" })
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
    description: 'Review not found or permission denied',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  async deleteReview(
    @Param('id') reviewId: string,
    @CurrentUser() user: { id: string },
  ) {
    return await this.reviewService.deleteReview(reviewId, user.id);
  }

  /**
   * Get reviews for a course
   */
  @Public()
  @Get('course/:courseId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get reviews for a course' })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    type: String,
  })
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
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course reviews retrieved successfully',
  })
  async getCourseReviews(
    @Param('courseId') courseId: string,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return await this.reviewService.getCourseReviews(
      courseId,
      skip ? Number(skip) : 0,
      take ? Number(take) : 10,
    );
  }

  /**
   * Get user's review for a specific course
   */
  @Get('my-review/:courseId')
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get user's review for a specific course" })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    type: String,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User review retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Review not found',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  async getUserCourseReview(
    @Param('courseId') courseId: string,
    @CurrentUser() user: { id: string },
  ) {
    return await this.reviewService.getUserCourseReview(user.id, courseId);
  }
}
