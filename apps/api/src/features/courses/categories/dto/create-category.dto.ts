import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const CreateCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: "Name is required" })
    .max(50, { message: "Name cannot exceed 50 characters" })
    .describe("Category name"),
  description: z
    .string()
    .trim()
    .max(255, { message: "Description cannot exceed 255 characters" })
    .optional()
    .describe("Optional category description"),
});

export class CreateCategoryDto extends createZodDto(CreateCategorySchema) {}
