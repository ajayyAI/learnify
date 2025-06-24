import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return await this.prisma.course.findMany({
      where: {
        deletedAt: null,
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        category: true,
        _count: {
          select: {
            enrollments: true,
            chapters: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async getStats() {
    const [totalCourses, publishedCourses, draftCourses, totalEnrollments] =
      await Promise.all([
        this.prisma.course.count({
          where: { deletedAt: null },
        }),
        this.prisma.course.count({
          where: { deletedAt: null, status: 'PUBLISHED' },
        }),
        this.prisma.course.count({
          where: { deletedAt: null, status: 'DRAFT' },
        }),
        this.prisma.enrollment.count(),
      ]);

    return {
      totalCourses,
      publishedCourses,
      draftCourses,
      totalEnrollments,
    };
  }
}
