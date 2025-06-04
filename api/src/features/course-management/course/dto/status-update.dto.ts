import { PublishStatus } from '@prisma/client';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/**
 * DTO for updating the status of a course (publish/unpublish)
 */
export const StatusUpdateSchema = z
  .object({
    status: z
      .nativeEnum(PublishStatus)
      .describe('New status for the course (PUBLISHED, DRAFT, ARCHIVED)'),
  })
  .strict();

export class StatusUpdateDto extends createZodDto(StatusUpdateSchema) {}
