import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const UpdateCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: "Name cannot be empty" })
    .max(50, { message: "Name cannot exceed 50 characters" })
    .optional()
    .describe("Category name"),
  description: z
    .string()
    .trim()
    .max(255, { message: "Description cannot exceed 255 characters" })
    .optional()
    .describe("Optional category description"),
});

export class UpdateCategoryDto extends createZodDto(UpdateCategorySchema) {}
