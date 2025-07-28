import {
  ValidationError,
  ValidationResult,
  ValidationWarning,
} from '@/core/types';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AssetStatus,
  ContentType,
  Prisma,
  PublishStatus,
} from '@prisma/client';
import { LessonDocumentContent } from '../types/publishing.types';

// Regex constants for performance optimization
const WORD_SPLIT_REGEX = /\s+/;
const HEADING_REGEX = /<h[1-6]|#\s/;
const PARAGRAPH_REGEX = /<p>/;

// Lesson with relations type for validation
type LessonWithRelations = Prisma.LessonGetPayload<{
  include: {
    chapter: {
      include: {
        course: {
          select: {
            id: true;
            status: true;
            title: true;
          };
        };
      };
    };
    mediaAsset: {
      select: {
        id: true;
        status: true;
        muxPlaybackId: true;
        duration: true;
        fileName: true;
        mimeType: true;
      };
    };
    resources: {
      include: {
        asset: {
          select: {
            id: true;
            fileName: true;
            mimeType: true;
            objectKey: true;
            status: true;
          };
        };
      };
    };
  };
}>;

/**
 * Pure validation service for lessons - no transactions, just validation logic
 */
@Injectable()
export class LessonValidationService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Validate lesson for publishing - pure validation without transactions
   */
  async validateLesson(lessonId: string): Promise<ValidationResult> {
    const lesson = await this.getLessonWithRelations(lessonId);

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    return this.validateLessonForPublishing(lesson);
  }

  /**
   * Comprehensive lesson validation logic
   */
  private validateLessonForPublishing(
    lesson: LessonWithRelations,
  ): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    this.validateBasicLessonInfo(lesson, errors);
    this.validateLessonContent(lesson, errors, warnings);
    this.validateLessonAssets(lesson, errors, warnings);

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate basic lesson information
   */
  private validateBasicLessonInfo(
    lesson: LessonWithRelations,
    errors: ValidationError[],
  ): void {
    if (lesson.status === PublishStatus.PUBLISHED) {
      errors.push({
        field: 'status',
        message: 'Lesson is already published',
        code: 'LESSON_ALREADY_PUBLISHED',
      });
    }

    if (!lesson.title?.trim()) {
      errors.push({
        field: 'title',
        message: 'Lesson title is required',
        code: 'LESSON_TITLE_REQUIRED',
      });
    } else if (lesson.title.length > 100) {
      errors.push({
        field: 'title',
        message: 'Lesson title cannot exceed 100 characters',
        code: 'LESSON_TITLE_TOO_LONG',
      });
    }

    if (lesson.description && lesson.description.length > 500) {
      errors.push({
        field: 'description',
        message: 'Lesson description cannot exceed 500 characters',
        code: 'LESSON_DESCRIPTION_TOO_LONG',
      });
    }

    if (!lesson.contentType) {
      errors.push({
        field: 'contentType',
        message: 'Lesson content type is required',
        code: 'LESSON_CONTENT_TYPE_REQUIRED',
      });
    }
  }

  /**
   * Validate lesson content based on type
   */
  private validateLessonContent(
    lesson: LessonWithRelations,
    errors: ValidationError[],
    warnings: ValidationWarning[],
  ): void {
    if (lesson.contentType === ContentType.VIDEO) {
      this.validateVideoContent(lesson, errors, warnings);
    } else if (lesson.contentType === ContentType.DOCUMENT) {
      this.validateDocumentContent(lesson, errors, warnings);
    }
  }

  /**
   * Validate video content
   */
  private validateVideoContent(
    lesson: LessonWithRelations,
    errors: ValidationError[],
    warnings: ValidationWarning[],
  ): void {
    if (!lesson.mediaAssetId || !lesson.mediaAsset) {
      errors.push({
        field: 'mediaAsset',
        message: 'Video lesson must have media content before publishing',
        code: 'LESSON_NO_VIDEO_ASSET',
      });
      return;
    }

    if (lesson.mediaAsset.status !== AssetStatus.READY) {
      errors.push({
        field: 'mediaAsset',
        message:
          'Video content is still processing. Please wait before publishing.',
        code: 'LESSON_VIDEO_NOT_READY',
      });
    }

    if (!lesson.mediaAsset.muxPlaybackId) {
      errors.push({
        field: 'mediaAsset',
        message: 'Video must have a valid playback ID',
        code: 'LESSON_VIDEO_NO_PLAYBACK_ID',
      });
    }

    if (lesson.mediaAsset.duration) {
      const durationMinutes = lesson.mediaAsset.duration / 60;

      if (durationMinutes < 1) {
        warnings.push({
          field: 'mediaAsset',
          message:
            'Video is very short (less than 1 minute). Consider adding more content.',
          code: 'LESSON_VIDEO_TOO_SHORT',
        });
      } else if (durationMinutes > 120) {
        warnings.push({
          field: 'mediaAsset',
          message:
            'Video is very long (over 2 hours). Consider breaking into smaller lessons.',
          code: 'LESSON_VIDEO_TOO_LONG',
        });
      }
    }
  }

  /**
   * Validate document content with industry standards
   */
  private validateDocumentContent(
    lesson: LessonWithRelations,
    errors: ValidationError[],
    warnings: ValidationWarning[],
  ): void {
    const content = lesson.content as unknown as LessonDocumentContent | null;

    if (!content || !content.body?.trim()) {
      errors.push({
        field: 'content',
        message: 'Document lesson must have content before publishing',
        code: 'LESSON_NO_DOCUMENT_CONTENT',
      });
      return;
    }

    const bodyLength = content.body.trim().length;
    const wordCount = content.body.trim().split(WORD_SPLIT_REGEX).length;

    const MIN_CHARACTERS = 100;
    const MAX_CHARACTERS = 50000;
    const MIN_WORDS = 5;
    const MAX_WORDS = 8000;

    if (bodyLength < MIN_CHARACTERS) {
      errors.push({
        field: 'content',
        message: `Document content must be at least ${MIN_CHARACTERS} characters (currently ${bodyLength})`,
        code: 'LESSON_DOCUMENT_TOO_SHORT',
      });
    }

    if (wordCount < MIN_WORDS) {
      errors.push({
        field: 'content',
        message: `Document content must be at least ${MIN_WORDS} words (currently ${wordCount})`,
        code: 'LESSON_DOCUMENT_INSUFFICIENT_WORDS',
      });
    }

    if (bodyLength > MAX_CHARACTERS) {
      errors.push({
        field: 'content',
        message: `Document content cannot exceed ${MAX_CHARACTERS} characters (currently ${bodyLength})`,
        code: 'LESSON_DOCUMENT_TOO_LONG',
      });
    }

    if (wordCount > MAX_WORDS) {
      errors.push({
        field: 'content',
        message: `Document content cannot exceed ${MAX_WORDS} words (currently ${wordCount})`,
        code: 'LESSON_DOCUMENT_TOO_MANY_WORDS',
      });
    }

    if (wordCount < 200) {
      warnings.push({
        field: 'content',
        message:
          'Consider adding more detailed content for better learning experience',
        code: 'LESSON_DOCUMENT_COULD_BE_LONGER',
      });
    }

    if (wordCount > 5000) {
      warnings.push({
        field: 'content',
        message:
          'Very long content. Consider breaking into multiple lessons for better engagement',
        code: 'LESSON_DOCUMENT_CONSIDER_SPLITTING',
      });
    }

    const hasHeadings = HEADING_REGEX.test(content.body);
    const hasParagraphs =
      content.body.includes('\n\n') || PARAGRAPH_REGEX.test(content.body);

    if (!hasHeadings && wordCount > 500) {
      warnings.push({
        field: 'content',
        message:
          'Consider adding headings to improve content structure and readability',
        code: 'LESSON_DOCUMENT_NO_HEADINGS',
      });
    }

    if (!hasParagraphs && wordCount > 200) {
      warnings.push({
        field: 'content',
        message:
          'Consider breaking content into paragraphs for better readability',
        code: 'LESSON_DOCUMENT_NO_PARAGRAPHS',
      });
    }
  }

  /**
   * Validate lesson assets and resources
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: no
  private validateLessonAssets(
    lesson: LessonWithRelations,
    errors: ValidationError[],
    warnings: ValidationWarning[],
  ): void {
    if (lesson.resources && lesson.resources.length > 0) {
      for (const resource of lesson.resources) {
        if (!resource.title?.trim()) {
          errors.push({
            field: 'resources',
            message: 'All lesson resources must have a title',
            code: 'LESSON_RESOURCE_NO_TITLE',
          });
        }

        if (
          resource.resourceType === 'INTERNAL' &&
          resource.asset &&
          resource.asset.status !== AssetStatus.READY
        ) {
          errors.push({
            field: 'resources',
            message: `Resource "${resource.title}" is not ready for publishing`,
            code: 'LESSON_RESOURCE_NOT_READY',
          });
        }

        if (resource.resourceType === 'EXTERNAL' && !resource.externalUrl) {
          errors.push({
            field: 'resources',
            message: `External resource "${resource.title}" must have a valid URL`,
            code: 'LESSON_RESOURCE_NO_URL',
          });
        }
      }
    }

    if (!lesson.resources || lesson.resources.length === 0) {
      warnings.push({
        field: 'resources',
        message: 'Consider adding supplementary resources to enhance learning',
        code: 'LESSON_NO_RESOURCES',
      });
    }
  }

  /**
   * Get lesson with all necessary relations for validation
   */
  private async getLessonWithRelations(
    lessonId: string,
  ): Promise<LessonWithRelations | null> {
    return await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        chapter: {
          include: {
            course: {
              select: {
                id: true,
                status: true,
                title: true,
              },
            },
          },
        },
        mediaAsset: {
          select: {
            id: true,
            status: true,
            muxPlaybackId: true,
            duration: true,
            fileName: true,
            mimeType: true,
          },
        },
        resources: {
          include: {
            asset: {
              select: {
                id: true,
                fileName: true,
                mimeType: true,
                objectKey: true,
                status: true,
              },
            },
          },
        },
      },
    });
  }
}
