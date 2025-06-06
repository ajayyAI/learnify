import { createZodDto } from 'nestjs-zod';
import { CreateCategorySchema } from './create-category.dto';

const UpdateCategorySchema = CreateCategorySchema.strict().partial();

export class UpdateCategoryDto extends createZodDto(UpdateCategorySchema) {}
