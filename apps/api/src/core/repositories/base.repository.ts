import { Logger } from "@nestjs/common";
import { PaginatedResponse, PaginationMeta } from "@learnify/types";
import {
  createPaginatedResponse,
  createPaginationMeta,
} from "../utils/pagination.utils";

export abstract class BaseRepository {
  protected readonly logger: Logger;

  constructor(repositoryName: string) {
    this.logger = new Logger(repositoryName);
  }

  protected createPaginatedResult<T>(
    items: T[],
    totalItems: number,
    query: { page: number; limit: number } | { skip: number; take: number },
  ): PaginatedResponse<T> {
    const pagination = createPaginationMeta(query, totalItems);
    return createPaginatedResponse(items, pagination);
  }

  protected createPaginationMeta(
    query: { page: number; limit: number } | { skip: number; take: number },
    totalItems: number,
  ): PaginationMeta {
    return createPaginationMeta(query, totalItems);
  }
}
