import { BaseRepository } from '@/core/repositories/base.repository';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { UpdateReviewVisibilityDto } from './dto';

/**
 * Service for handling admin review operations
 */
@Injectable()
export class ReviewAdminService extends BaseRepository {
  constructor(private readonly prisma: PrismaService) {
    super('ReviewAdminService');
  }

  /**
   * Get all reviews with pagination and filtering
   */
  async getAllReviews(
    skip = 0,
    take = 10,
    courseId?: string,
    isVisible?: boolean,
  ) {
    const skipVal = skip ? Number.parseInt(String(skip), 10) : 0;
    const takeVal = take ? Number.parseInt(String(take), 10) : 10;

    this.logger.log(
      `Getting all reviews: skip=${skipVal}, take=${takeVal}, courseId=${courseId}, isVisible=${isVisible}`,
    );

    const where: Prisma.CourseReviewWhereInput = {};
    if (courseId) {
      where.courseId = courseId;
    }
    if (isVisible !== undefined) {
      where.isVisible = isVisible;
    }

    const [reviews, totalItems] = await Promise.all([
      this.prisma.courseReview.findMany({
        where,
        skip: skipVal,
        take: takeVal,
        orderBy: { createdAt: 'desc' },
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
      }),
      this.prisma.courseReview.count({ where }),
    ]);

    const mappedReviews = reviews.map((review) => ({
      id: review.id,
      courseId: review.courseId,
      userId: review.userId,
      ratingValue: review.ratingValue,
      reviewText: review.reviewText,
      isVisible: review.isVisible,
      helpfulCount: review.helpfulCount,
      createdAt: review.createdAt.toISOString(),
      updatedAt: review.updatedAt.toISOString(),
      user: {
        id: review.user.id,
        name: review.user.name,
        email: review.user.email,
        image: review.user.image,
      },
      course: {
        id: review.course.id,
        title: review.course.title,
        slug: review.course.slug,
      },
    }));

    return this.createPaginatedResult(mappedReviews, totalItems, {
      skip: skipVal,
      take: takeVal,
    });
  }

  /**
   * Get review by ID
   */
  async getReviewById(reviewId: string) {
    const review = await this.prisma.courseReview.findUnique({
      where: { id: reviewId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            role: true,
          },
        },
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
            averageRating: true,
            reviewCount: true,
          },
        },
      },
    });

    if (!review) {
      throw new NotFoundException(`Review with ID ${reviewId} not found`);
    }

    return {
      id: review.id,
      courseId: review.courseId,
      userId: review.userId,
      ratingValue: review.ratingValue,
      reviewText: review.reviewText,
      isVisible: review.isVisible,
      helpfulCount: review.helpfulCount,
      createdAt: review.createdAt.toISOString(),
      updatedAt: review.updatedAt.toISOString(),
      user: {
        id: review.user.id,
        name: review.user.name,
        email: review.user.email,
        image: review.user.image,
        role: review.user.role,
      },
      course: {
        id: review.course.id,
        title: review.course.title,
        slug: review.course.slug,
        averageRating: review.course.averageRating,
        reviewCount: review.course.reviewCount,
      },
    };
  }

  /**
   * Update review visibility
   */
  async updateReviewVisibility(
    reviewId: string,
    dto: UpdateReviewVisibilityDto,
  ) {
    try {
      const review = await this.prisma.courseReview.update({
        where: { id: reviewId },
        data: {
          isVisible: dto.isVisible,
          updatedAt: new Date(),
        },
        include: {
          course: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      });

      // Update course statistics after visibility change
      await this.updateCourseStatistics(review.courseId);

      this.logger.log(
        `Review ${reviewId} visibility updated to ${dto.isVisible}`,
      );

      return {
        id: review.id,
        courseId: review.courseId,
        isVisible: review.isVisible,
        updatedAt: review.updatedAt.toISOString(),
        course: review.course,
      };
    } catch (error) {
      if (error.code === 'P2025') {
        throw new NotFoundException(`Review with ID ${reviewId} not found`);
      }
      throw error;
    }
  }

  /**
   * Delete review (admin only)
   */
  async deleteReview(reviewId: string) {
    try {
      const review = await this.prisma.courseReview.delete({
        where: { id: reviewId },
        select: {
          id: true,
          courseId: true,
          user: {
            select: {
              name: true,
              email: true,
            },
          },
          course: {
            select: {
              title: true,
            },
          },
        },
      });

      // Update course statistics after deletion
      await this.updateCourseStatistics(review.courseId);

      this.logger.log(`Review ${reviewId} deleted by admin`);

      return {
        message: 'Review deleted successfully',
        deletedReview: {
          id: review.id,
          courseId: review.courseId,
          user: review.user,
          course: review.course,
        },
      };
    } catch (error) {
      if (error.code === 'P2025') {
        throw new NotFoundException(`Review with ID ${reviewId} not found`);
      }
      throw error;
    }
  }

  /**
   * Get review statistics
   */
  async getReviewStatistics() {
    const [totalReviews, visibleReviews, hiddenReviews, ratingDistribution] =
      await Promise.all([
        this.prisma.courseReview.count(),
        this.prisma.courseReview.count({ where: { isVisible: true } }),
        this.prisma.courseReview.count({ where: { isVisible: false } }),
        this.prisma.courseReview.groupBy({
          by: ['ratingValue'],
          _count: {
            id: true,
          },
          where: { isVisible: true },
        }),
      ]);

    const averageRating = await this.prisma.courseReview.aggregate({
      _avg: {
        ratingValue: true,
      },
      where: { isVisible: true },
    });

    return {
      totalReviews,
      visibleReviews,
      hiddenReviews,
      averageRating: averageRating._avg.ratingValue || 0,
      ratingDistribution: ratingDistribution.reduce(
        (acc, item) => {
          acc[item.ratingValue] = item._count.id;
          return acc;
        },
        {} as Record<number, number>,
      ),
    };
  }

  /**
   * Update course statistics
   */
  private async updateCourseStatistics(courseId: string) {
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
