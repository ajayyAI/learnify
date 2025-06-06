import { createZodDto } from 'nestjs-zod';
import { CreateChapterSchema } from './create-chapter.dto';

export const UpdateChapterSchema = CreateChapterSchema.omit({
  courseId: true,
}).partial();

export class UpdateChapterDto extends createZodDto(UpdateChapterSchema) {}
