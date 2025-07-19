import { ContentType } from '@prisma/client';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/**
 * Schema for lesson resource updates
 */
export const LessonResourceUpdateSchema = z
  .object({
    id: z
      .string()
      .optional()
      .describe('Resource ID - omit for new resources, provide for existing'),
    type: z.enum(['INTERNAL', 'EXTERNAL']).describe('Resource type'),
    title: z
      .string()
      .min(1, 'Resource title is required')
      .max(200, 'Resource title cannot exceed 200 characters')
      .describe('Resource title'),
    assetId: z.string().optional().describe('Asset ID for internal resources'),
    externalUrl: z
      .string()
      .url('Must be a valid URL')
      .optional()
      .describe('URL for external resources'),
  })
  .strict()
  .refine(
    (data) => {
      if (data.type === 'INTERNAL') {
        return Boolean(data.assetId);
      }
      if (data.type === 'EXTERNAL') {
        return Boolean(data.externalUrl);
      }
      return true;
    },
    {
      message:
        'Internal resources require assetId, external resources require externalUrl',
    },
  );

/**
 * Schema for lesson updates within curriculum structure
 */
export const LessonUpdateSchema = z
  .object({
    id: z
      .string()
      .optional()
      .describe('Lesson ID - omit for new lessons, provide for existing'),
    title: z
      .string()
      .min(1, 'Lesson title is required')
      .max(100, 'Lesson title cannot exceed 100 characters')
      .describe('Lesson title'),
    description: z
      .string()
      .max(500, 'Lesson description cannot exceed 500 characters')
      .optional()
      .describe('Lesson description'),
    contentType: z
      .nativeEnum(ContentType)
      .describe('Type of lesson content (VIDEO, DOCUMENT)'),
    displayOrder: z
      .number()
      .int()
      .min(1, 'Display order must be at least 1')
      .describe('Order of lesson within chapter'),
    isFreePreview: z
      .boolean()
      .default(false)
      .describe('Whether lesson is available as free preview'),
    resources: z
      .array(LessonResourceUpdateSchema)
      .max(20, 'Lesson cannot have more than 20 resources')
      .default([])
      .describe('Resources attached to this lesson'),
  })
  .strict();

/**
 * Schema for chapter updates within curriculum structure
 */
export const ChapterUpdateSchema = z
  .object({
    id: z
      .string()
      .optional()
      .describe('Chapter ID - omit for new chapters, provide for existing'),
    title: z
      .string()
      .min(1, 'Chapter title is required')
      .max(100, 'Chapter title cannot exceed 100 characters')
      .describe('Chapter title'),
    description: z
      .string()
      .max(500, 'Chapter description cannot exceed 500 characters')
      .optional()
      .describe('Chapter description'),
    displayOrder: z
      .number()
      .int()
      .min(1, 'Display order must be at least 1')
      .describe('Order of chapter within course'),
    lessons: z
      .array(LessonUpdateSchema)
      .min(0, 'Chapters can have zero or more lessons')
      .max(50, 'Chapter cannot have more than 50 lessons')
      .describe('Lessons within this chapter'),
  })
  .strict();

/**
 * Schema for curriculum structure updates
 */
export const CurriculumUpdateSchema = z
  .object({
    chapters: z
      .array(ChapterUpdateSchema)
      .min(1, 'Course must have at least one chapter')
      .max(25, 'Course cannot have more than 25 chapters')
      .describe('Chapters within the course curriculum'),
  })
  .strict();

/**
 * DTO for updating course curriculum structure
 */
export class CurriculumUpdateDto extends createZodDto(CurriculumUpdateSchema) {}

/**
 * DTO for chapter updates
 */
export class ChapterUpdateDto extends createZodDto(ChapterUpdateSchema) {}

/**
 * DTO for lesson updates
 */
export class LessonUpdateDto extends createZodDto(LessonUpdateSchema) {}

/**
 * DTO for lesson resource updates
 */
export class LessonResourceUpdateDto extends createZodDto(
  LessonResourceUpdateSchema,
) {}

/**
 * Type definitions for curriculum update operations
 */
export type CurriculumUpdateInput = z.infer<typeof CurriculumUpdateSchema>;
export type ChapterUpdateInput = z.infer<typeof ChapterUpdateSchema>;
export type LessonUpdateInput = z.infer<typeof LessonUpdateSchema>;
export type LessonResourceUpdateInput = z.infer<
  typeof LessonResourceUpdateSchema
>;
