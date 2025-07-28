import { createZodDto } from 'nestjs-zod';
import { AdminCreateCategorySchema } from './create-category.dto';

const AdminUpdateCategorySchema = AdminCreateCategorySchema.strict().partial();

export class UpdateCategoryDto extends createZodDto(
  AdminUpdateCategorySchema,
) {}
