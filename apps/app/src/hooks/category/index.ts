import {
  addCategory,
  editCategory,
  getCategoriesData,
} from '@/actions/category';
import type { mockCategories } from '@/actions/mock2';
import {
  type CategoryFormValues,
  CategorySchema,
} from '@/components/forms/categories/schema';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Category } from '@learnify/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';

export const useCategoryForm = (initialData?: Category) => {
  const defaultValues: Partial<CategoryFormValues> = {
    name: initialData?.name || '',
    slug: initialData?.slug || '',
    description: initialData?.description || '',
    parentId: initialData?.parentId || null,
  };

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(CategorySchema),
    defaultValues,
  });

  return {
    register,
    handleSubmit,
    errors,
    reset,
  };
};

export const useCategoriesTable = () => {
  return useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: getCategoriesData,
    staleTime: 5 * 60 * 1000,
  });
};

export const useAddCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Parameters<typeof addCategory>[0]) => addCategory(data),
    onSuccess: (newCategory) => {
      // Invalidate categories query to refetch the updated list
      queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });

      // Optionally, update the cache optimistically
      if (newCategory.success && newCategory.data) {
        queryClient.setQueryData(
          ['admin', 'categories'],
          (old: typeof mockCategories | undefined) => {
            return [...(old || []), newCategory.data];
          }
        );
      }
    },
  });
};

export const useEditCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Parameters<typeof editCategory>[1];
    }) => editCategory(id, data),
    onSuccess: (response) => {
      // Invalidate categories query to refetch the updated list
      queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });

      // Optionally, update the cache optimistically
      if (response.success && response.data) {
        queryClient.setQueryData(
          ['admin', 'categories'],
          (old: typeof mockCategories | undefined) => {
            return (old || []).map((category) =>
              category.id === response.data.id ? response.data : category
            );
          }
        );
      }
    },
  });
};
