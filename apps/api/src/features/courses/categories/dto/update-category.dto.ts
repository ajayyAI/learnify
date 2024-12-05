import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const UpdateCategorySchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(50, "Name cannot exceed 50 characters")
    .optional()
    .describe("Category name"),
  description: z
    .string()
    .optional()
    .describe("Optional category description"),
});

export class UpdateCategoryDto extends createZodDto(UpdateCategorySchema) {}
