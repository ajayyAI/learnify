import type { CategoryFormValues } from '@/components/forms/category/schema';
import type {
  ApiClientResponse,
  PaginationParams,
  TransformedPaginatedResponse,
} from '@/lib/api/types';
import type { Category } from '@learnify/types';
import { apiClient } from '../lib/api/api-client';
import { CATEGORY_BASE_PATH } from './constants';

type ReadonlyCategory = Readonly<Category>;
type ReadonlyCategoryFormValues = Readonly<CategoryFormValues>;

/**
 * Retrieves all categories with pagination
 * @param params - Pagination parameters
 * @returns Paginated list of categories
 */
export const getAllCategories = async (
  params?: PaginationParams
): Promise<
  ApiClientResponse<TransformedPaginatedResponse<ReadonlyCategory>>
> => {
  try {
    const response = await apiClient<{
      items: ReadonlyCategory[];
      meta: {
        pagination: TransformedPaginatedResponse<ReadonlyCategory>['pagination'];
      };
    }>(CATEGORY_BASE_PATH, { params });

    if (response.data) {
      return {
        data: {
          items: response.data?.items,
          pagination: response.data?.meta?.pagination,
        },
        error: null,
        status: response.status,
        success: true,
      };
    }

    return {
      data: null,
      error: response.error,
      status: response.status,
      success: false,
    };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error ? error.message : 'Failed to fetch categories',
      status: 500,
      success: false,
    };
  }
};

/**
 * Gets a category by its ID
 * @param id - Category ID
 * @returns Category data
 */
export const getCategoryById = async (
  id: string
): Promise<ApiClientResponse<ReadonlyCategory>> => {
  const response = await apiClient<ReadonlyCategory>(
    `${CATEGORY_BASE_PATH}/${id}`
  );
  return {
    ...response,
    success: response.data !== null,
  };
};

/**
 * Gets a category by its slug
 * @param slug - Category slug
 * @returns Category data
 */
export const getCategoryBySlug = async (
  slug: string
): Promise<ApiClientResponse<ReadonlyCategory>> => {
  const response = await apiClient<ReadonlyCategory>(
    `${CATEGORY_BASE_PATH}/slug/${slug}`
  );
  return {
    ...response,
    success: response.data !== null,
  };
};

/**
 * Creates a new category
 * @param data - Category creation data
 * @returns Created category
 */
export const createCategory = async (
  data: ReadonlyCategoryFormValues
): Promise<ApiClientResponse<ReadonlyCategory>> => {
  const response = await apiClient<ReadonlyCategory>(CATEGORY_BASE_PATH, {
    method: 'POST',
    body: data,
  });
  return { ...response, success: response.data !== null };
};

/**
 * Updates an existing category
 * @param id - Category ID
 * @param data - Category update data
 * @returns Updated category
 */
export const updateCategory = async (
  id: string,
  data: Partial<ReadonlyCategoryFormValues>
): Promise<ApiClientResponse<ReadonlyCategory>> => {
  const response = await apiClient<ReadonlyCategory>(
    `${CATEGORY_BASE_PATH}/${id}`,
    {
      method: 'PATCH',
      body: data,
    }
  );
  return { ...response, success: response.data !== null };
};

/**
 * Deletes a category
 * @param id - Category ID
 * @returns Success response
 */
export const deleteCategory = async (
  id: string
): Promise<ApiClientResponse<void>> => {
  const response = await apiClient<void>(`${CATEGORY_BASE_PATH}/${id}`, {
    method: 'DELETE',
  });
  return { ...response, success: response.status === 200 };
};
