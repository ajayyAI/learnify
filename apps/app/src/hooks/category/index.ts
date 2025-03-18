import {
  addCategory,
  editCategory,
  getCategoriesData,
} from '@/actions/category';
import {
  type CategoryFormValues,
  CategorySchema,
} from '@/components/forms/category/schema';
import type { PaginationMeta } from '@/lib/api';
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

export interface ApiMutationResponse<T> {
  readonly success: boolean;
  readonly data: T | null;
  readonly error?: {
    readonly message: string;
    readonly code?: string;
  };
  readonly message?: string;
  readonly status: number;
  readonly pagination?: PaginationMeta;
}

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

export const useCategoriesTable = () => {
  return useQuery({
    queryKey,
    queryFn: async () => {
      return await getCategoriesData();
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
      // Cancel any outgoing refetches to prevent them from overwriting our optimistic update
      await queryClient.cancelQueries({ queryKey });

      // Snapshot the previous state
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
        // Ensure we refetch to get the correct state from the server
        queryClient.invalidateQueries({ queryKey });
      }
    },
    onError: (error, _newData, context) => {
      // Revert to the previous state if there's an error
      if (context?.previousCategories) {
        queryClient.setQueryData(queryKey, context.previousCategories);
      }
      toast.error(error?.message || 'Error creating category');
    },
    onSettled: () => {
      // Always refetch after error or success to ensure the cache is in sync with the server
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
