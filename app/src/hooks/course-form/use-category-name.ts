import { useCategories } from '@/hooks/category';
import { useMemo } from 'react';

/**
 * Custom hook to resolve category ID to category name
 * This is useful for displaying category names while storing IDs in the form
 */
export function useCategoryName(categoryId: string | undefined | null) {
  const { data: categories = [], isLoading } = useCategories();

  const categoryName = useMemo(() => {
    if (!categoryId || isLoading) {
      return 'Web Development'; // Default fallback
    }

    const category = categories.find((cat) => cat.id === categoryId);
    return category?.name || 'Web Development';
  }, [categoryId, categories, isLoading]);

  return {
    categoryName,
    isLoading,
    categories,
  };
}

/**
 * Hook specifically for course forms to get both ID and name
 */
export function useCourseCategory(categoryId: string | undefined | null) {
  const { categoryName, isLoading, categories } = useCategoryName(categoryId);

  const categoryData = useMemo(() => {
    if (!categoryId) return null;

    return categories.find((cat) => cat.id === categoryId) || null;
  }, [categoryId, categories]);

  return {
    categoryId,
    categoryName,
    categoryData,
    isLoading,
    categories,
  };
}
