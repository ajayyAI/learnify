import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const SearchUserSchema = z
  .object({
    q: z
      .string()
      .min(1, { message: 'Search query must be at least 1 characters' })
      .optional(),
    skip: z.number().int().default(0),
    take: z.number().int().default(10),
  })
  .strict();

/**
 * DTO for searching users
 */
export class SearchUserDto extends createZodDto(SearchUserSchema) {}
