import { CourseLevel } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const learningItemSchema = z
  .string()
  .trim()
  .min(5, { message: "Item must be at least 5 characters" })
  .max(100, { message: "Item cannot exceed 100 characters" });

export const UpdateCourseSchema = z
  .object({
    title: z
      .string()
      .trim()
      .max(100, { message: "Title cannot exceed 100 characters" })
      .optional()
      .describe("Course title"),
    subtitle: z
      .string()
      .trim()
      .max(200, { message: "Subtitle cannot exceed 200 characters" })
      .optional()
      .describe("Course subtitle"),
    description: z.string().trim().optional().describe("Course description"),
    categoryId: z.string().optional().describe("Category ID"),
    level: z.nativeEnum(CourseLevel).optional().describe("Course level"),
    learningObjectives: z
      .array(learningItemSchema)
      .max(20, { message: "Maximum 20 learning objectives allowed" })
      .optional()
      .describe("Learning objectives"),
    prerequisites: z
      .array(learningItemSchema)
      .max(20, { message: "Maximum 20 prerequisites allowed" })
      .optional()
      .describe("Prerequisites"),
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
    salePriceEndDate: z.coerce
      .date()
      .optional()
      .nullable()
      .describe("Sale price end date"),
    thumbnailId: z.string().optional().describe("Thumbnail asset ID"),
    promoVideoId: z.string().optional().describe("Promo video asset ID"),
  })
  .strict()
  .refine(
    (data) => {
      if (data.price && data.salePrice) {
        return (
          Number.parseFloat(data.salePrice) < Number.parseFloat(data.price)
        );
      }
      return true;
    },
    {
      message: "Sale price must be less than regular price",
      path: ["salePrice"],
    },
  )
  .refine(
    (data) => {
      if (data.salePrice && data.salePriceEndDate) {
        return new Date(data.salePriceEndDate) > new Date();
      }
      return true;
    },
    {
      message: "Sale end date must be in the future",
      path: ["salePriceEndDate"],
    },
  );

export class UpdateCourseDto extends createZodDto(UpdateCourseSchema) {}
