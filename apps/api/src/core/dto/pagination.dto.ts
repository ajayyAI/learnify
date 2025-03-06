import { PaginationMeta } from "@learnify/types";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import { createPaginationMeta } from "../utils/pagination.utils";

export const PaginationSchema = z.object({
  page: z
    .number()
    .int()
    .min(1)
    .optional()
    .default(1)
    .describe("Current page number (1-indexed)"),
  limit: z
    .number()
    .int()
    .min(1)
    .max(100)
    .optional()
    .default(10)
    .describe("Number of items per page"),
});

export const SortingSchema = z.object({
  field: z.string().describe("Field to sort by"),
  direction: z.enum(["asc", "desc"]).default("asc").describe("Sort direction"),
});

export class PaginationDto extends createZodDto(PaginationSchema) {
  toOffsetPagination(): { skip: number; take: number } {
    return {
      skip: (this.page - 1) * this.limit,
      take: this.limit,
    };
  }

  toPaginationMeta(totalItems: number): PaginationMeta {
    return createPaginationMeta(
      {
        page: this.page,
        limit: this.limit,
      },
      totalItems,
    );
  }
}
