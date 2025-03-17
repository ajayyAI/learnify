import { PaginatedResponse, PaginationMeta } from "@learnify/types";

export function createPaginatedResponse<T>(
  items: T[],
  pagination: PaginationMeta,
): PaginatedResponse<T> {
  const enhancedPagination = {
    ...pagination,
    totalPages: Math.max(1, pagination.totalPages),
  };

  return {
    items,
    meta: {
      pagination: enhancedPagination,
    },
  };
}

export function createPaginationMeta(
  query: { page: number; limit: number } | { skip: number; take: number },
  totalItems: number,
): PaginationMeta {
  const page =
    "page" in query ? query.page : Math.floor(query.skip / query.take) + 1;
  const limit = "limit" in query ? query.limit : query.take;

  const totalPages = Math.max(1, Math.ceil(totalItems / limit));

  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}

export function isPaginatedResponse<T>(
  data: unknown,
): data is PaginatedResponse<T> {
  if (!data || typeof data !== "object") {
    return false;
  }

  const record = data as Record<string, unknown>;

  return (
    "items" in record &&
    Array.isArray(record.items) &&
    "meta" in record &&
    record.meta !== null &&
    typeof record.meta === "object" &&
    "pagination" in (record.meta as Record<string, unknown>) &&
    (record.meta as Record<string, unknown>).pagination !== null &&
    typeof (record.meta as Record<string, unknown>).pagination === "object"
  );
}
