import { createZodDto } from "nestjs-zod";
import { z } from "zod";

// Base schema for shared section properties
const SectionBaseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters long")
    .max(100, "Title cannot exceed 100 characters")
    .regex(
      /^[\w\s\-'.]+$/i,
      "Title can only contain letters, numbers, spaces, and basic punctuation",
    )
    .describe("Section title"),

  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters long")
    .max(500, "Description cannot exceed 500 characters")
    .optional()
    .nullable()
    .describe("Section description"),

  isPublished: z
    .boolean()
    .optional()
    .default(false)
    .describe("Section publish status"),
}).strict();

// Schema for creating a new section
export const CreateSectionSchema = SectionBaseSchema;

// Schema for updating an existing section
export const UpdateSectionSchema = SectionBaseSchema.partial();

// Schema for reordering sections
export const ReorderSectionSchema = z.object({
  sourceSectionId: z
    .string()
    .uuid()
    .describe("ID of the section to be moved"),
    
  targetSectionId: z
    .string()
    .uuid()
    .describe("ID of the section to move relative to"),
    
  position: z
    .enum(["before", "after"])
    .describe("Whether to place the source before or after the target"),
}).strict();

// Create DTOs from schemas
export class CreateSectionDto extends createZodDto(CreateSectionSchema) {}
export class UpdateSectionDto extends createZodDto(UpdateSectionSchema) {}
export class ReorderSectionDto extends createZodDto(ReorderSectionSchema) {}
