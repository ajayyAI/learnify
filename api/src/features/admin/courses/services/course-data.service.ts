import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable } from '@nestjs/common';

import { FullCourse } from '../course.types';
import { getStandardCourseInclude } from './course-query.helper';
import { CourseTransformationService } from './course-transformation.service';

@Injectable()
export class CourseDataService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transformationService: CourseTransformationService,
  ) {}
  /**
   * Finds a single course by ID with full details
   */
  async findCourseById(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: {
        id: courseId,
        deletedAt: null,
      },
      include: getStandardCourseInclude(),
    });

    if (!course) {
      throw new Error('Course not found');
    }

    return await this.transformationService.transformCourseToResponse(
      course as unknown as FullCourse,
    );
  }
}
