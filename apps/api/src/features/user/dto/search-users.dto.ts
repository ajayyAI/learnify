import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const SearchUsersSchema = z.object({
  query: z
    .string()
    .min(1, "Search query cannot be empty")
    .max(100, "Search query is too long")
    .describe("Search query string to find users"),
  page: z
    .string()
    .optional()
    .transform((val) => (val ? Number(val) : 1))
    .pipe(z.number().min(1, "Page must be greater than 0"))
    .describe("Page number (starts from 1)"),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? Number(val) : 10))
    .pipe(
      z
        .number()
        .min(1, "Limit must be greater than 0")
        .max(50, "Maximum limit is 50"),
    )
    .describe("Number of items per page"),
});

export class SearchUsersDto extends createZodDto(SearchUsersSchema) {}
