import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreateReviewDto, UpdateReviewDto } from './dto';
import { ReviewRepository } from './review.repository';

/**
 * Service for handling user review operations
 */
@Injectable()
export class ReviewService {
  constructor(private readonly reviewRepository: ReviewRepository) {}

  /**
   * Create a new review
   */
  async createReview(userId: string, data: CreateReviewDto) {
    // Check if user is enrolled in the course
    const isEnrolled = await this.reviewRepository.isUserEnrolledInCourse(
      userId,
      data.courseId,
    );

    if (!isEnrolled) {
      throw new ForbiddenException(
        'You must be enrolled in the course to leave a review',
      );
    }

    // Check if user has already reviewed this course
    const hasReviewed = await this.reviewRepository.hasUserReviewedCourse(
      userId,
      data.courseId,
    );

    if (hasReviewed) {
      throw new BadRequestException(
        'You have already reviewed this course. You can update your existing review instead.',
      );
    }

    try {
      const review = await this.reviewRepository.createReview(userId, data);

      // Update course statistics
      await this.reviewRepository.updateCourseStatistics(data.courseId);

      return review;
    } catch (error) {
      if (error.code === 'P2002') {
        throw new BadRequestException('You have already reviewed this course');
      }
      throw error;
    }
  }

  /**
   * Update user's review
   */
  async updateReview(reviewId: string, userId: string, data: UpdateReviewDto) {
    try {
      const review = await this.reviewRepository.updateReview(
        reviewId,
        userId,
        data,
      );

      // Update course statistics
      await this.reviewRepository.updateCourseStatistics(review.course.id);

      return review;
    } catch (error) {
      if (error.code === 'P2025') {
        throw new NotFoundException(
          'Review not found or you do not have permission to update it',
        );
      }
      throw error;
    }
  }

  /**
   * Delete user's review
   */
  async deleteReview(reviewId: string, userId: string) {
    try {
      const review = await this.reviewRepository.deleteReview(reviewId, userId);

      // Update course statistics
      await this.reviewRepository.updateCourseStatistics(review.courseId);

      return { message: 'Review deleted successfully' };
    } catch (error) {
      if (error.code === 'P2025') {
        throw new NotFoundException(
          'Review not found or you do not have permission to delete it',
        );
      }
      throw error;
    }
  }

  /**
   * Get reviews for a course
   */
  async getCourseReviews(courseId: string, skip = 0, take = 10) {
    return await this.reviewRepository.getCourseReviews(courseId, skip, take);
  }

  /**
   * Get user's review for a specific course
   */
  async getUserCourseReview(userId: string, courseId: string) {
    const review = await this.reviewRepository.getUserCourseReview(
      userId,
      courseId,
    );

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    return review;
  }
}
