import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const OrderDirectionEnum = z.enum(["asc", "desc"]);

export const ChapterQuerySchema = z
  .object({
    skip: z
      .union([
        z.string().transform((val) => Number.parseInt(val, 10)),
        z.number(),
      ])
      .pipe(z.number().int().min(0))
      .optional()
      .default(0)
      .describe("Number of items to skip for pagination"),
    take: z
      .union([
        z.string().transform((val) => Number.parseInt(val, 10)),
        z.number(),
      ])
      .pipe(z.number().int().min(1))
      .optional()
      .default(10)
      .describe("Number of items to take for pagination"),
    orderByField: z
      .string()
      .optional()
      .default("displayOrder")
      .describe("Field to order by (e.g., 'displayOrder', 'createdAt')"),
    orderByDirection: OrderDirectionEnum.optional()
      .default("asc")
      .describe("Direction of ordering"),
    courseId: z.string().optional().describe("Filter chapters by course ID"),
    includeLessons: z
      .union([z.string().transform((val) => val === "true"), z.boolean()])
      .pipe(z.boolean())
      .optional()
      .default(false)
      .describe("Include lessons in the response"),
  })
  .strict();

export class ChapterQueryDto extends createZodDto(ChapterQuerySchema) {}
