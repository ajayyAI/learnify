import { CourseLevel, PublishStatus } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

export const CourseQuerySchema = z.object({
  skip: z
    .union([
      z.string().transform((val) => Number.parseInt(val, 10)),
      z.number(),
    ])
    .pipe(
      z
        .number()
        .int()
        .min(0, { message: "Skip must be a non-negative integer" }),
    )
    .optional()
    .default(0)
    .describe("Number of items to skip for pagination"),
  take: z
    .union([
      z.string().transform((val) => Number.parseInt(val, 10)),
      z.number(),
    ])
    .pipe(z.number().int().min(1, { message: "Take must be at least 1" }))
    .optional()
    .default(10)
    .describe("Number of items to take for pagination"),
  orderByField: z
    .string()
    .optional()
    .default("createdAt")
    .describe("Field to order by"),
  orderByDirection: z
    .enum(["asc", "desc"])
    .optional()
    .default("desc")
    .describe("Direction of ordering"),
  categoryId: z.string().optional().describe("Filter by category ID"),
  creatorId: z.string().optional().describe("Filter by creator ID"),
  level: z
    .nativeEnum(CourseLevel)
    .optional()
    .describe("Filter by course level"),
  status: z
    .nativeEnum(PublishStatus)
    .optional()
    .describe("Filter by publish status"),
  searchTerm: z
    .string()
    .trim()
    .optional()
    .describe("Search term for course title or description"),
  includeRelations: z
    .union([z.string().transform((val) => val === "true"), z.boolean()])
    .pipe(z.boolean())
    .optional()
    .default(false)
    .describe("Include course relations"),
});

export class CourseQueryDto extends createZodDto(CourseQuerySchema) {}
