import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type { Category } from '@learnify/types';
import {
  type QueryKey,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useForm } from 'react-hook-form';

import {
  type CategoryFormValues,
  CategorySchema,
} from '@/components/forms/category/schema';
import {
  createCategory,
  getAllCategories,
  deleteCategory as removeCategory,
  updateCategory,
} from '@/services/category-service';

const queryKey: QueryKey = ['admin', 'categories'];

/**
 * Hook for category form management
 */
export const useCategoryForm = (initial?: Category) => {
  const defaultValues: Partial<CategoryFormValues> = {
    name: initial?.name ?? '',
    description: initial?.description ?? '',
  };
  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(CategorySchema),
    defaultValues,
  });
  return form;
};

/**
 * Hook to fetch all categories
 */
export const useCategories = () =>
  useQuery<Category[], Error>({
    queryKey,
    queryFn: async () => {
      const resp = await getAllCategories();
      if (!resp.success || !resp.data)
        throw new Error(resp.error ?? 'Failed to fetch categories');
      return resp.data.items;
    },
    staleTime: 5 * 60 * 1000,
  });

/**
 * Hook to add a category
 */
export const useAddCategory = ({
  onSuccess,
}: { onSuccess?: () => void } = {}) => {
  const qc = useQueryClient();
  const { mutate: addCategory, isPending } = useMutation<
    Category,
    Error,
    CategoryFormValues,
    { previous?: Category[] }
  >({
    mutationFn: (data) =>
      createCategory(data).then((r) => {
        if (!r.success) throw new Error(r.error ?? 'Error creating category');
        return r.data as Category;
      }),
    onMutate: async (newData) => {
      await qc.cancelQueries({ queryKey });
      const previous = qc.getQueryData<Category[]>(queryKey);
      // Optimistic update
      if (previous) {
        const optimistic: Category = {
          id: `temp-${Date.now()}`,
          name: newData.name,
          description: newData.description,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          courseCount: 0,
          slug: '',
        };
        qc.setQueryData(queryKey, [...previous, optimistic]);
      }
      return { previous };
    },
    onError: (_error, _data, ctx) => {
      if (ctx?.previous) qc.setQueryData(queryKey, ctx.previous);
      toast.error('Error creating category');
    },
    onSuccess: () => {
      toast.success('Category created');
      if (onSuccess) onSuccess();
    },
    onSettled: () => qc.invalidateQueries({ queryKey }),
  });
  const handleSubmit = (data: CategoryFormValues) => addCategory(data);
  return { handleSubmit, isPending };
};

/**
 * Hook to edit a category
 */
export const useEditCategory = (params: {
  category: Category;
  onSuccess?: () => void;
}) => {
  const { category, onSuccess } = params;
  const qc = useQueryClient();
  const { mutate: editCategory, isPending } = useMutation<
    Category,
    Error,
    CategoryFormValues,
    { previous?: Category[] }
  >({
    mutationFn: (data) =>
      updateCategory(category.id, data).then((r) => {
        if (!r.success) throw new Error(r.error ?? 'Error updating category');
        return r.data as Category;
      }),
    onMutate: async (newData) => {
      await qc.cancelQueries({ queryKey });
      const previous = qc.getQueryData<Category[]>(queryKey);
      if (previous) {
        qc.setQueryData(
          queryKey,
          previous.map((c) =>
            c.id === category.id
              ? { ...c, ...newData, updatedAt: new Date().toISOString() }
              : c
          )
        );
      }
      return { previous };
    },
    onError: (_error, _data, ctx) => {
      if (ctx?.previous) qc.setQueryData(queryKey, ctx.previous);
      toast.error('Error updating category');
    },
    onSuccess: () => {
      toast.success('Category updated');
      if (onSuccess) onSuccess();
    },
    onSettled: () => qc.invalidateQueries({ queryKey }),
  });
  const handleSubmit = (data: CategoryFormValues) => editCategory(data);
  return { handleSubmit, isPending };
};

/**
 * Hook to delete a category
 */
export const useDeleteCategory = ({
  onSuccess,
}: { onSuccess?: () => void } = {}) => {
  const qc = useQueryClient();
  const { mutate: deleteCategory, isPending: isDeleting } = useMutation<
    void,
    Error,
    string,
    { previous?: Category[] }
  >({
    mutationFn: async (id) => {
      const res = await removeCategory(id);
      if (!res.success) {
        throw new Error(res.error ?? 'Error deleting category');
      }
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey });
      const previous = qc.getQueryData<Category[]>(queryKey);
      if (previous) {
        qc.setQueryData(
          queryKey,
          previous.filter((c) => c.id !== id)
        );
      }
      return { previous };
    },
    onError: (error, _id, ctx) => {
      if (ctx?.previous) qc.setQueryData(queryKey, ctx.previous);
      toast.error(error.message);
    },
    onSuccess: () => {
      toast.success('Category deleted');
      if (onSuccess) onSuccess();
    },
    onSettled: () => qc.invalidateQueries({ queryKey }),
  });
  return { deleteCategory, isDeleting };
};
