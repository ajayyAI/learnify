import { PaginationMeta } from "@learnify/types";

/**
 * Interface for responses that contain pagination data directly in the response object
 */
export interface DirectPaginationData {
  page: number;
  limit?: number;
  pageSize?: number;
  totalItems: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
  [key: string]: unknown;
}

/**
 * Interface for responses that contain pagination data in a meta object
 */
export interface ResponseWithMetaPagination {
  meta?: {
    pagination?: Partial<PaginationMeta>;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

/**
 * Safely get a number value from an object with a default fallback
 */
export function getNumberValue(
  obj: Record<string, unknown>,
  key: string,
  defaultValue: number,
): number {
  const value = obj[key];
  if (typeof value === "number" && !Number.isNaN(value)) {
    return value;
  }
  return defaultValue;
}

/**
 * Safely get a boolean value from an object with a default fallback
 */
export function getBooleanValue(
  obj: Record<string, unknown>,
  key: string,
  defaultValue: boolean,
): boolean {
  const value = obj[key];
  if (typeof value === "boolean") {
    return value;
  }
  return defaultValue;
}

/**
 * Type guard to check if response has meta.pagination structure
 */
export function hasMetaPagination(
  data: unknown,
): data is ResponseWithMetaPagination {
  if (!data || typeof data !== "object") {
    return false;
  }

  const record = data as Record<string, unknown>;

  return (
    "meta" in record &&
    record.meta !== null &&
    typeof record.meta === "object" &&
    "pagination" in (record.meta as Record<string, unknown>)
  );
}

/**
 * Type guard to check if response has direct pagination properties
 */
export function hasDirectPagination(
  data: unknown,
): data is DirectPaginationData {
  if (!data || typeof data !== "object") {
    return false;
  }

  const record = data as Record<string, unknown>;

  return (
    "page" in record &&
    typeof record.page === "number" &&
    "totalItems" in record &&
    typeof record.totalItems === "number"
  );
}

/**
 * Extracts pagination from meta.pagination structure
 */
export function extractMetaPagination(
  data: ResponseWithMetaPagination,
): PaginationMeta | undefined {
  const paginationData = data.meta?.pagination;

  if (!paginationData || typeof paginationData !== "object") {
    return undefined;
  }

  // Create a standardized pagination object
  const pagination: PaginationMeta = {
    page: getNumberValue(paginationData as Record<string, unknown>, "page", 1),
    limit: getNumberValue(
      paginationData as Record<string, unknown>,
      "limit",
      10,
    ),
    totalItems: getNumberValue(
      paginationData as Record<string, unknown>,
      "totalItems",
      0,
    ),
    totalPages: getNumberValue(
      paginationData as Record<string, unknown>,
      "totalPages",
      1,
    ),
    hasNextPage: getBooleanValue(
      paginationData as Record<string, unknown>,
      "hasNextPage",
      false,
    ),
    hasPreviousPage: getBooleanValue(
      paginationData as Record<string, unknown>,
      "hasPreviousPage",
      false,
    ),
  };

  return pagination;
}

/**
 * Extracts pagination from direct pagination properties
 */
export function extractDirectPagination(
  data: DirectPaginationData,
): PaginationMeta {
  const page = getNumberValue(data, "page", 1);
  const limit =
    getNumberValue(data, "limit", 0) || getNumberValue(data, "pageSize", 10);
  const totalItems = getNumberValue(data, "totalItems", 0);
  const totalPages =
    getNumberValue(data, "totalPages", 0) ||
    (limit > 0 ? Math.ceil(totalItems / limit) : 1);

  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: getBooleanValue(data, "hasNextPage", page < totalPages),
    hasPreviousPage: getBooleanValue(data, "hasPreviousPage", page > 1),
  };
}

/**
 * Extracts pagination data from different response formats
 */
export function extractPaginationData(
  data: unknown,
): PaginationMeta | undefined {
  if (!data || typeof data !== "object") {
    return undefined;
  }

  // Check for nested pagination in meta object
  if (hasMetaPagination(data)) {
    const pagination = extractMetaPagination(data);

    // Remove pagination from original data to avoid duplication
    if (pagination && data.meta) {
      data.meta.pagination = undefined;
    }

    return pagination;
  }

  // Check for direct pagination properties
  if (hasDirectPagination(data)) {
    return extractDirectPagination(data);
  }

  return undefined;
}
