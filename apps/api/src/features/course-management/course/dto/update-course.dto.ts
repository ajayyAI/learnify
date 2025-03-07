import { CourseLevel, PublishStatus } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

export const UpdateCourseSchema = z.object({
  title: z
    .string()
    .max(100, { message: "Title cannot exceed 100 characters" })
    .optional()
    .describe("Course title"),
  subtitle: z
    .string()
    .max(200, { message: "Subtitle cannot exceed 200 characters" })
    .optional()
    .describe("Course subtitle"),
  description: z.string().optional().describe("Course description"),
  status: z
    .nativeEnum(PublishStatus)
    .optional()
    .describe("Course publish status"),
  categoryId: z.string().optional().describe("Category ID"),
  level: z.nativeEnum(CourseLevel).optional().describe("Course level"),
  learningObjectives: z
    .array(z.string())
    .optional()
    .describe("Learning objectives"),
  prerequisites: z.array(z.string()).optional().describe("Prerequisites"),
  language: z.string().optional().describe("Course language"),
  price: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, {
      message: "Price must be a valid decimal (e.g., 29.99)",
    })
    .optional()
    .describe("Course price"),
  salePrice: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, {
      message: "Sale price must be a valid decimal (e.g., 19.99)",
    })
    .optional()
    .describe("Sale price"),
  salePriceEndDate: z.coerce.date().optional().describe("Sale price end date"),
  thumbnailId: z.string().optional().describe("Thumbnail asset ID"),
  promoVideoId: z.string().optional().describe("Promo video asset ID"),
});

export class UpdateCourseDto extends createZodDto(UpdateCourseSchema) {}
