import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const instructorUpdateSchema = z.object({
  instructorId: z.string(),
  role: z.enum(['LEAD', 'CO_INSTRUCTOR', 'TEACHING_ASSISTANT']),
  isFeatured: z.boolean().default(false),
  canEdit: z.boolean().default(false),
  canManageQA: z.boolean().default(false),
  displayOrder: z.number().int().min(0),
});

export const CourseInstructorsUpdateSchema = z.object({
  instructors: z.array(instructorUpdateSchema),
});

export class CourseInstructorsUpdateDto extends createZodDto(
  CourseInstructorsUpdateSchema,
) {}
