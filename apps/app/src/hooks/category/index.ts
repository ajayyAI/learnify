import {
  addCategory,
  deleteCategory,
  editCategory,
  getCategories,
} from '@/actions/category';
import {
  type CategoryFormValues,
  CategorySchema,
} from '@/components/forms/category/schema';
import type { ApiMutationResponse } from '@/lib/api';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type { Category } from '@learnify/types';
import {
  type QueryKey,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';

const queryKey: QueryKey = ['admin', 'categories'];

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

export const useCategories = () => {
  return useQuery({
    queryKey,
    queryFn: async () => {
      const response = await getCategories();
      if (!response.success || !response.data) {
        throw new Error('Failed to fetch categories');
      }
      return response.data;
    },
    staleTime: 5 * 60 * 1000,
  });
};

export const useAddCategory = ({
  onSuccess,
}: {
  onSuccess?: () => void;
} = {}) => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: (data: Readonly<CategoryFormValues>) => addCategory(data),
    onMutate: async (newData) => {
      await queryClient.cancelQueries({ queryKey });

      const previousCategories =
        queryClient.getQueryData<ApiMutationResponse<Category[]>>(queryKey);

      const optimisticCategory: Partial<Category> = {
        id: `temp-${Date.now()}`, // Temporary ID until server responds
        name: newData.name,
        slug: newData.slug,
        description: newData.description || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      queryClient.setQueryData<ApiMutationResponse<Category[]>>(
        queryKey,
        (oldResponse) => {
          if (!oldResponse) return previousCategories;

          return {
            ...oldResponse,
            data: oldResponse.data
              ? [...oldResponse.data, optimisticCategory as Category]
              : [optimisticCategory as Category],
          };
        }
      );

      return { previousCategories };
    },
    onSuccess: (response) => {
      if (response.success && response.data) {
        toast.success(`${response.data.name} has been created successfully`);
        router.refresh();

        if (onSuccess) {
          onSuccess();
        }
      } else {
        toast.error(response.message || 'Failed to create category');
        queryClient.invalidateQueries({ queryKey });
      }
    },
    onError: (error, _newData, context) => {
      if (context?.previousCategories) {
        queryClient.setQueryData(queryKey, context.previousCategories);
      }
      toast.error(error?.message || 'Error creating category');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  const handleSubmit = (data: CategoryFormValues) => {
    mutate({
      name: data.name,
      slug: data.slug,
      description: data.description || '',
    });
  };

  return { handleSubmit, isPending };
};

export const useEditCategory = ({
  category,
  onSuccess,
}: {
  category: Category;
  onSuccess?: () => void;
}) => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: (data: Readonly<CategoryFormValues>) =>
      editCategory(category.id, data),
    onMutate: async (newData) => {
      await queryClient.cancelQueries({ queryKey });

      const previousCategories =
        queryClient.getQueryData<ApiMutationResponse<Category[]>>(queryKey);

      const optimisticCategory: Category = {
        ...category,
        name: newData.name,
        slug: newData.slug,
        description: newData.description || '',
        updatedAt: new Date().toISOString(),
      };

      queryClient.setQueryData<ApiMutationResponse<Category[]>>(
        queryKey,
        (oldResponse) => {
          if (!oldResponse || !oldResponse.data) return previousCategories;

          return {
            ...oldResponse,
            data: oldResponse.data.map((item) =>
              item.id === category.id ? optimisticCategory : item
            ),
          };
        }
      );

      return { previousCategories };
    },
    onSuccess: (response) => {
      if (response.success && response.data) {
        toast.success(`${response.data.name} has been updated successfully`);
        router.refresh();

        if (onSuccess) {
          onSuccess();
        }
      } else {
        toast.error(response.message || 'Failed to update category');
        queryClient.invalidateQueries({ queryKey });
      }
    },
    onError: (error, _newData, context) => {
      if (context?.previousCategories) {
        queryClient.setQueryData(queryKey, context.previousCategories);
      }
      toast.error(error?.message || 'Error updating category');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  const handleSubmit = (data: CategoryFormValues) => {
    mutate({
      name: data.name,
      slug: data.slug,
      description: data.description || '',
    });
  };

  return { handleSubmit, isPending };
};

/**
 * Hook for deleting a category
 * @param onSuccess - Optional callback to be called on successful deletion
 * @returns mutation function and loading state
 */
export const useDeleteCategory = ({
  onSuccess,
}: {
  onSuccess?: () => void;
} = {}) => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: (categoryId: string) => deleteCategory(categoryId),
    onMutate: async (categoryId) => {
      await queryClient.cancelQueries({ queryKey });

      const previousCategories =
        queryClient.getQueryData<ApiMutationResponse<Category[]>>(queryKey);

      // Optimistically remove the category from the cache
      queryClient.setQueryData<ApiMutationResponse<Category[]>>(
        queryKey,
        (oldResponse) => {
          if (!oldResponse || !oldResponse.data) return previousCategories;

          return {
            ...oldResponse,
            data: oldResponse.data.filter((item) => item.id !== categoryId),
          };
        }
      );

      return { previousCategories };
    },
    onSuccess: (_response, _categoryId) => {
      toast.success('Category has been deleted successfully');
      router.refresh();

      if (onSuccess) {
        onSuccess();
      }
    },
    onError: (error, _categoryId, context) => {
      if (context?.previousCategories) {
        queryClient.setQueryData(queryKey, context.previousCategories);
      }
      toast.error(error?.message || 'Error deleting category');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  return { deleteCategory: mutate, isDeleting: isPending };
};
