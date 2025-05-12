import { BaseRepository } from "@/core/repositories/base.repository";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { endOfMonth, format, startOfMonth, subMonths } from "date-fns";

@Injectable()
export class DashboardService extends BaseRepository {
  constructor(private readonly prisma: PrismaService) {
    super("DashboardService");
  }

  /**
   * Get dashboard analytics data
   * @returns Dashboard analytics data with trends
   */
  async getDashboardAnalytics() {
    this.logger.log("Getting dashboard analytics data");

    // Current month data
    const currentDate = new Date();
    const startOfCurrentMonth = startOfMonth(currentDate);
    const endOfCurrentMonth = endOfMonth(currentDate);

    // Previous month data
    const startOfPreviousMonth = startOfMonth(subMonths(currentDate, 1));
    const endOfPreviousMonth = endOfMonth(subMonths(currentDate, 1));

    // Get active users count (users who had any activity in the last 30 days)
    // This includes sessions, enrollments, or course progress
    const thirtyDaysAgo = subMonths(currentDate, 1);
    const sixtyDaysAgo = subMonths(currentDate, 2);

    const [currentActiveUsers, previousActiveUsers] = await Promise.all([
      this.prisma.user.count({
        where: {
          OR: [
            {
              sessions: {
                some: {
                  createdAt: {
                    gte: thirtyDaysAgo,
                  },
                },
              },
            },
            {
              enrollments: {
                some: {
                  lastAccessedAt: {
                    gte: thirtyDaysAgo,
                  },
                },
              },
            },
            {
              completedLessons: {
                some: {
                  updatedAt: {
                    gte: thirtyDaysAgo,
                  },
                },
              },
            },
          ],
        },
      }),
      this.prisma.user.count({
        where: {
          OR: [
            {
              sessions: {
                some: {
                  createdAt: {
                    gte: sixtyDaysAgo,
                    lt: thirtyDaysAgo,
                  },
                },
              },
            },
            {
              enrollments: {
                some: {
                  lastAccessedAt: {
                    gte: sixtyDaysAgo,
                    lt: thirtyDaysAgo,
                  },
                },
              },
            },
            {
              completedLessons: {
                some: {
                  updatedAt: {
                    gte: sixtyDaysAgo,
                    lt: thirtyDaysAgo,
                  },
                },
              },
            },
          ],
        },
      }),
    ]);

    // Get courses created count (only published courses)
    const [currentCoursesCreated, previousCoursesCreated] = await Promise.all([
      this.prisma.course.count({
        where: {
          publishedAt: {
            gte: startOfCurrentMonth,
            lte: endOfCurrentMonth,
          },
          status: "PUBLISHED",
        },
      }),
      this.prisma.course.count({
        where: {
          publishedAt: {
            gte: startOfPreviousMonth,
            lte: endOfPreviousMonth,
          },
          status: "PUBLISHED",
        },
      }),
    ]);

    // Get new enrollments count (only active enrollments)
    const [currentEnrollments, previousEnrollments] = await Promise.all([
      this.prisma.enrollment.count({
        where: {
          enrolledAt: {
            gte: startOfCurrentMonth,
            lte: endOfCurrentMonth,
          },
          status: "ACTIVE",
        },
      }),
      this.prisma.enrollment.count({
        where: {
          enrolledAt: {
            gte: startOfPreviousMonth,
            lte: endOfPreviousMonth,
          },
          status: "ACTIVE",
        },
      }),
    ]);

    // Get revenue (completed payments minus refunds)
    const [currentRevenueData, previousRevenueData] = await Promise.all([
      this.prisma.$queryRaw<
        Array<{ totalAmount: Prisma.Decimal; totalRefunds: Prisma.Decimal }>
      >`
        SELECT 
          COALESCE(SUM(amount), 0) as "totalAmount",
          COALESCE(SUM(CASE WHEN "refundedAmount" IS NOT NULL THEN "refundedAmount" ELSE 0 END), 0) as "totalRefunds"
        FROM payment
        WHERE status = 'COMPLETED'
        AND "createdAt" >= ${startOfCurrentMonth}
        AND "createdAt" <= ${endOfCurrentMonth}
      `,
      this.prisma.$queryRaw<
        Array<{ totalAmount: Prisma.Decimal; totalRefunds: Prisma.Decimal }>
      >`
        SELECT 
          COALESCE(SUM(amount), 0) as "totalAmount",
          COALESCE(SUM(CASE WHEN "refundedAmount" IS NOT NULL THEN "refundedAmount" ELSE 0 END), 0) as "totalRefunds"
        FROM payment
        WHERE status = 'COMPLETED'
        AND "createdAt" >= ${startOfPreviousMonth}
        AND "createdAt" <= ${endOfPreviousMonth}
      `,
    ]);

    // Calculate net revenue (total amount - refunds)
    const currentRevenue =
      Number(currentRevenueData[0]?.totalAmount || 0) -
      Number(currentRevenueData[0]?.totalRefunds || 0);
    const previousRevenue =
      Number(previousRevenueData[0]?.totalAmount || 0) -
      Number(previousRevenueData[0]?.totalRefunds || 0);

    // Calculate trends (percentage change)
    const calculateTrend = (current: number, previous: number): number => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return Math.round(((current - previous) / previous) * 100);
    };

    const analytics = {
      activeUsers: {
        current: currentActiveUsers,
        previous: previousActiveUsers,
      },
      coursesCreated: {
        current: currentCoursesCreated,
        previous: previousCoursesCreated,
      },
      newEnrollments: {
        current: currentEnrollments,
        previous: previousEnrollments,
      },
      revenue: {
        current: currentRevenue,
        previous: previousRevenue,
      },
    };

    const trends = {
      users: calculateTrend(
        analytics.activeUsers.current,
        analytics.activeUsers.previous,
      ),
      courses: calculateTrend(
        analytics.coursesCreated.current,
        analytics.coursesCreated.previous,
      ),
      enrollments: calculateTrend(
        analytics.newEnrollments.current,
        analytics.newEnrollments.previous,
      ),
      revenue: calculateTrend(
        analytics.revenue.current,
        analytics.revenue.previous,
      ),
    };

    return { data: analytics, trends };
  }

  /**
   * Get enrollment chart data
   * @param months Number of months to include in the chart
   * @returns Enrollment chart data
   */
  async getEnrollmentChartData(months = 12) {
    this.logger.log(`Getting enrollment chart data for ${months} months`);

    const currentDate = new Date();
    const chartData: Array<{
      name: string;
      enrollments: number;
      revenue: number;
    }> = [];

    // Generate data for each month
    for (let i = months - 1; i >= 0; i--) {
      const targetMonth = subMonths(currentDate, i);
      const startOfTargetMonth = startOfMonth(targetMonth);
      const endOfTargetMonth = endOfMonth(targetMonth);

      // Get enrollments and revenue for the month
      const [enrollmentCount, revenueData] = await Promise.all([
        this.prisma.enrollment.count({
          where: {
            enrolledAt: {
              gte: startOfTargetMonth,
              lte: endOfTargetMonth,
            },
            status: "ACTIVE",
          },
        }),
        this.prisma.$queryRaw<
          Array<{ totalAmount: Prisma.Decimal; totalRefunds: Prisma.Decimal }>
        >`
          SELECT 
            COALESCE(SUM(amount), 0) as "totalAmount",
            COALESCE(SUM(CASE WHEN "refundedAmount" IS NOT NULL THEN "refundedAmount" ELSE 0 END), 0) as "totalRefunds"
          FROM payment
          WHERE status = 'COMPLETED'
          AND "createdAt" >= ${startOfTargetMonth}
          AND "createdAt" <= ${endOfTargetMonth}
        `,
      ]);

      // Calculate net revenue
      const netRevenue =
        Number(revenueData[0]?.totalAmount || 0) -
        Number(revenueData[0]?.totalRefunds || 0);

      chartData.push({
        name: format(targetMonth, "MMM yyyy"),
        enrollments: enrollmentCount,
        revenue: netRevenue,
      });
    }

    return chartData;
  }

  /**
   * Get recent enrollments
   * @param limit Number of recent enrollments to return
   * @returns Recent enrollments
   */
  async getRecentEnrollments(limit = 10) {
    this.logger.log(`Getting ${limit} recent enrollments`);

    const enrollments = await this.prisma.enrollment.findMany({
      take: limit,
      orderBy: {
        enrolledAt: "desc" as Prisma.SortOrder,
      },
      where: {
        status: {
          in: ["ACTIVE", "COMPLETED"],
        },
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
        payment: {
          select: {
            amount: true,
            status: true,
            completedAt: true,
          },
        },
      },
    });

    const mappedEnrollments = enrollments.map((enrollment) => ({
      id: enrollment.id,
      status: enrollment.status,
      progressPercentage: enrollment.progressPercentage,
      enrolledAt: enrollment.enrolledAt.toISOString(),
      user: {
        id: enrollment.user.id,
        name: enrollment.user.name,
        email: enrollment.user.email,
        image: enrollment.user.image,
      },
      course: {
        id: enrollment.course.id,
        title: enrollment.course.title,
        slug: enrollment.course.slug,
      },
      payment: enrollment.payment
        ? {
            amount: Number(enrollment.payment.amount),
            status: enrollment.payment.status,
            completedAt: enrollment.payment.completedAt?.toISOString(),
          }
        : null,
    }));

    return mappedEnrollments;
  }

  /**
   * Get recent users
   * @param limit Number of recent users to return
   * @returns Recent users
   */
  async getRecentUsers(limit = 10) {
    this.logger.log(`Getting ${limit} recent users`);

    const users = await this.prisma.user.findMany({
      take: limit,
      orderBy: {
        createdAt: "desc",
      },
      where: {
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        isActive: true,
        emailVerified: true,
        createdAt: true,
        _count: {
          select: {
            enrollments: true,
            coursesCreated: true,
          },
        },
        enrollments: {
          take: 1,
          orderBy: {
            enrolledAt: "desc",
          },
          select: {
            enrolledAt: true,
          },
        },
      },
    });

    const mappedUsers = users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      role: user.role,
      isActive: user.isActive,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt.toISOString(),
      enrollmentCount: user._count.enrollments,
      coursesCreated: user._count.coursesCreated,
      lastEnrollment: user.enrollments[0]?.enrolledAt.toISOString() || null,
    }));

    return mappedUsers;
  }
}
