import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Content, ContentState, ContentType, Section } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";

export interface SectionValidationResult {
  isValid: boolean;
  errors: string[];
  metadata?: {
    totalDuration: number;
    contentCount: number;
  };
}

export interface SectionWithContents extends Section {
  contents: Content[];
}

@Injectable()
export class SectionValidationService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Validate a section for publishing
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: ignore
  async validateForPublish(
    sectionId: string,
    courseId: string,
  ): Promise<SectionValidationResult> {
    const section = await this.prisma.section.findFirst({
      where: {
        id: sectionId,
        courseId,
      },
      include: {
        course: {
          select: {
            status: true,
          },
        },
        contents: {
          select: {
            id: true,
            title: true,
            type: true,
            duration: true,
            content: true,
            videoId: true,
          },
        },
      },
    });

    if (!section) {
      throw new NotFoundException(
        `Section ${sectionId} not found in course ${courseId}`,
      );
    }

    // // Check if course is in draft state
    // if (section.course.status === ContentState.PUBLISHED) {
    //   throw new BadRequestException('Cannot modify sections of a published course');
    // }

    const errors: string[] = [];
    let totalDuration = 0;

    // Validate section has a title
    if (!section.title?.trim()) {
      errors.push("Section must have a title");
    }

    // Validate contents
    if (section.contents?.length > 0) {
      for (const content of section.contents) {
        // Validate content title
        if (!content.title?.trim()) {
          errors.push(`Content ${content.id} must have a title`);
        }

        // Validate video content
        if (content.type === ContentType.VIDEO) {
          if (!content.videoId) {
            errors.push(`Video content ${content.id} must have a video`);
          }
          if (content.duration) {
            totalDuration += content.duration;
          }
        }

        // Validate quiz/assignment content
        if (
          content.type === ContentType.QUIZ ||
          content.type === ContentType.ASSIGNMENT
        ) {
          if (!content.content) {
            errors.push(
              `${content.type} content ${content.id} must have content data`,
            );
          }
        }
      }
    } else {
      errors.push("Section must have at least one content item");
    }

    return {
      isValid: errors.length === 0,
      errors,
      metadata: {
        totalDuration,
        contentCount: section.contents.length,
      },
    };
  }

  /**
   * Validate a section for unpublishing
   */
  async validateForUnpublish(
    sectionId: string,
    courseId: string,
  ): Promise<void> {
    const section = await this.prisma.section.findFirst({
      where: {
        id: sectionId,
        courseId,
      },
      include: {
        course: {
          select: {
            status: true,
          },
        },
      },
    });

    if (!section) {
      throw new NotFoundException(
        `Section ${sectionId} not found in course ${courseId}`,
      );
    }

    if (!section.isPublished) {
      throw new BadRequestException(`Section ${sectionId} is not published`);
    }

    // Check if course is in draft state
    if (section.course.status === ContentState.PUBLISHED) {
      throw new BadRequestException(
        "Cannot modify sections of a published course",
      );
    }
  }

  /**
   * Validate that a course exists and is not archived
   */
  async validateCourseExists(courseId: string): Promise<void> {
    const course = await this.prisma.course.findUnique({
      where: {
        id: courseId,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!course) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }

    if (course.status === ContentState.ARCHIVED) {
      throw new BadRequestException(`Course ${courseId} is archived`);
    }
  }

  /**
   * Validate that a section exists in a course
   */
  async validateSectionExists(
    sectionId: string,
    courseId: string,
    requirePublished = false,
  ): Promise<SectionWithContents> {
    const section = await this.prisma.section.findFirst({
      where: {
        id: sectionId,
        courseId,
        ...(requirePublished && { isPublished: true }),
      },
      include: {
        contents: true,
      },
    });

    if (!section) {
      throw new NotFoundException(
        requirePublished
          ? `Published section ${sectionId} not found in course ${courseId}`
          : `Section ${sectionId} not found in course ${courseId}`,
      );
    }

    return section;
  }
}
