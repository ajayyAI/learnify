import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { Section } from '@prisma/client';

@Injectable()
export class SectionValidationService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Validate that a course exists
   * @throws NotFoundException if course not found
   */
  async validateCourseExists(courseId: string): Promise<void> {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true }
    });

    if (!course) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }
  }

  /**
   * Validate that a section exists in a course
   * @throws NotFoundException if section not found
   */
  async validateSectionExists(
    sectionId: string,
    courseId: string,
    requirePublished = false
  ): Promise<Section> {
    const section = await this.prisma.section.findFirst({
      where: {
        id: sectionId,
        courseId,
        ...(requirePublished && { isPublished: true })
      }
    });

    if (!section) {
      throw new NotFoundException(
        requirePublished
          ? `Published section ${sectionId} not found in course ${courseId}`
          : `Section ${sectionId} not found in course ${courseId}`
      );
    }

    return section;
  }
}
