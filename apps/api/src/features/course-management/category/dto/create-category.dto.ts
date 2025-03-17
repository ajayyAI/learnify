import { createZodDto } from "nestjs-zod";
import { z } from "zod";

export const CreateCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { message: "Name is required" })
      .max(50, { message: "Name cannot exceed 50 characters" })
      .describe("Category name"),
    slug: z
      .string()
      .trim()
      .max(60, { message: "Slug cannot exceed 60 characters" })
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
        message:
          "Slug must contain only lowercase letters, numbers, and hyphens",
      })
      .optional()
      .describe("Category slug (URL-friendly identifier)"),
    description: z.string().trim().optional().describe("Category description"),
    parentId: z
      .string()
      .optional()
      .describe("Parent category ID for hierarchical categories"),
  })
  .strict();

export class CreateCategoryDto extends createZodDto(CreateCategorySchema) {}
