import { CourseLevel } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

export const CreateCourseSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, { message: "Title is required" })
      .max(100, { message: "Title cannot exceed 100 characters" })
      .describe("Course title"),
    categoryId: z
      .string()
      .trim()
      .min(1, { message: "Category ID is required" })
      .describe("Category ID"),
    subtitle: z
      .string()
      .trim()
      .max(200, { message: "Subtitle cannot exceed 200 characters" })
      .optional()
      .describe("Course subtitle"),
    description: z.string().optional().describe("Course description"),
    level: z.nativeEnum(CourseLevel).optional().describe("Course level"),
  })
  .strict();

export class CreateCourseDto extends createZodDto(CreateCourseSchema) {}
