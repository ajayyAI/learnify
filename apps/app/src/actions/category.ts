import type { CategoryFormValues } from '@/components/forms/category/schema';
import {
  createCategory as apiCreateCategory,
  deleteCategory as apiDeleteCategory,
  updateCategory as apiUpdateCategory,
  getAllCategories,
} from '@/services';

/**
 * Fetches categories with pagination
 * @param page - Page number
 * @param limit - Items per page
 * @returns Categories data with pagination
 */
export const getCategoriesData = async (page = 1, limit = 10) => {
  try {
    const response = await getAllCategories({ page, limit });
    if (response.error) {
      return {
        success: false,
        status: response.status,
        message: response.error,
      };
    }
    return {
      success: true,
      status: 200,
      data: response.data?.items || [],
      pagination: response.data?.pagination,
    };
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'Failed to fetch categories';
    return {
      success: false,
      status: 500,
      message: errorMessage,
    };
  }
};

/**
 * Creates a new category
 * @param data - Category creation data
 * @returns Created category
 */
export const addCategory = async (data: Readonly<CategoryFormValues>) => {
  try {
    const response = await apiCreateCategory(data);

    if (response.error) {
      return {
        success: false,
        status: response.status,
        message: response.error,
      };
    }

    return {
      success: true,
      status: 200,
      data: response.data,
    };
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'Failed to add category';
    return {
      success: false,
      status: 500,
      message: errorMessage,
    };
  }
};

/**
 * Updates an existing category
 * @param id - Category ID
 * @param data - Category update data
 * @returns Updated category
 */
export const editCategory = async (
  id: string,
  data: Partial<Readonly<CategoryFormValues>>
) => {
  try {
    const response = await apiUpdateCategory(id, data);
    if (response.error) {
      return {
        success: false,
        status: response.status,
        message: response.error,
      };
    }

    return {
      success: true,
      status: 200,
      data: response.data,
    };
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'Failed to update category';
    return {
      success: false,
      status: 500,
      message: errorMessage,
    };
  }
};

/**
 * Deletes a category
 * @param id - Category ID
 * @returns Success response
 */
export const deleteCategory = async (id: string) => {
  try {
    const response = await apiDeleteCategory(id);

    if (response.error) {
      return {
        success: false,
        status: response.status,
        message: response.error,
      };
    }

    return {
      success: true,
      status: 200,
      data: null,
    };
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'Failed to delete category';
    return {
      success: false,
      status: 500,
      message: errorMessage,
    };
  }
};
