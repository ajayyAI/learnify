import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import type { CreateReviewDto, UpdateReviewDto } from './dto';

/**
 * Repository for handling review-related database operations
 */
@Injectable()
export class ReviewRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new review
   */
  async createReview(userId: string, data: CreateReviewDto) {
    return await this.prisma.courseReview.create({
      data: {
        userId,
        courseId: data.courseId,
        ratingValue: data.ratingValue,
        reviewText: data.reviewText,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
      },
    });
  }

  /**
   * Update a review
   */
  async updateReview(reviewId: string, userId: string, data: UpdateReviewDto) {
    return await this.prisma.courseReview.update({
      where: {
        id: reviewId,
        userId, // Ensure user can only update their own review
      },
      data: {
        ...data,
        updatedAt: new Date(),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
      },
    });
  }

  /**
   * Delete a review (user's own review)
   */
  async deleteReview(reviewId: string, userId: string) {
    return await this.prisma.courseReview.delete({
      where: {
        id: reviewId,
        userId, // Ensure user can only delete their own review
      },
    });
  }

  /**
   * Get reviews for a course with pagination
   */
  async getCourseReviews(courseId: string, skip = 0, take = 10) {
    const [reviews, total] = await Promise.all([
      this.prisma.courseReview.findMany({
        where: {
          courseId,
          isVisible: true,
        },
        skip,
        take,
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              image: true,
            },
          },
        },
      }),
      this.prisma.courseReview.count({
        where: {
          courseId,
          isVisible: true,
        },
      }),
    ]);

    return {
      items: reviews,
      pagination: {
        page: Math.floor(skip / take) + 1,
        limit: take,
        totalItems: total,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  /**
   * Get user's review for a specific course
   */
  async getUserCourseReview(userId: string, courseId: string) {
    return await this.prisma.courseReview.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
      },
    });
  }

  /**
   * Check if user has already reviewed a course
   */
  async hasUserReviewedCourse(
    userId: string,
    courseId: string,
  ): Promise<boolean> {
    const review = await this.prisma.courseReview.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
      select: { id: true },
    });

    return !!review;
  }

  /**
   * Check if user is enrolled in the course
   */
  async isUserEnrolledInCourse(
    userId: string,
    courseId: string,
  ): Promise<boolean> {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
      select: { id: true },
    });

    return !!enrollment;
  }

  /**
   * Update course statistics after review changes
   */
  async updateCourseStatistics(courseId: string) {
    const stats = await this.prisma.courseReview.aggregate({
      where: {
        courseId,
        isVisible: true,
      },
      _avg: {
        ratingValue: true,
      },
      _count: {
        id: true,
      },
    });

    await this.prisma.course.update({
      where: { id: courseId },
      data: {
        averageRating: stats._avg.ratingValue || 0,
        reviewCount: stats._count.id,
      },
    });

    return stats;
  }
}
