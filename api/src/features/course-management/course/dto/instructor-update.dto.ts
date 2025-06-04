import { InstructorRole } from '@prisma/client';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const InstructorUpdateSchema = z
  .object({
    role: z.nativeEnum(InstructorRole).optional(),
    isFeatured: z.boolean().optional(),
    canEdit: z.boolean().optional(),
    canManageQA: z.boolean().optional(),
    displayOrder: z.number().int().min(0).optional(),
  })
  .strict();

export class InstructorUpdateDto extends createZodDto(InstructorUpdateSchema) {}
