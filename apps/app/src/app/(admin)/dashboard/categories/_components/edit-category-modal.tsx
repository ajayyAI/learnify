'use client';

import CategoryForm from '@/components/forms/categories';
import type { CategoryFormValues } from '@/components/forms/categories/schema';
import { GlassModal } from '@/components/global/glass-modal';
import { useEditCategory } from '@/hooks/category';
import { Button } from '@learnify/design-system/components/ui/button';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type { Category } from '@learnify/types';
import { Edit } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type EditCategoryModalProps = {
  category: Category;
  id?: string;
};

export const EditCategoryModal = ({ category, id }: EditCategoryModalProps) => {
  const router = useRouter();
  const { mutate, isPending } = useEditCategory();
  const [open, setOpen] = useState(false);

  const handleSubmit = (data: CategoryFormValues) => {
    mutate(
      {
        id: category.id,
        data: {
          name: data.name,
          slug: data.slug,
          description: data.description || '',
        },
      },
      {
        onSuccess: (response) => {
          if (response.success) {
            toast.success(`${data.name} has been updated successfully`);
            router.refresh();
            setOpen(false);
          } else {
            toast.error('Failed to update category');
          }
        },
        onError: () => {
          toast.error('Error updating category');
        },
      }
    );
  };

  return (
    <GlassModal
      trigger={
        <Button variant="ghost" size="icon" id={id}>
          <Edit className="h-4 w-4" />
        </Button>
      }
      title="Edit Category"
      description="Update the selected category details."
      open={open}
      onOpenChange={setOpen}
    >
      <CategoryForm
        initialData={category}
        onSubmit={handleSubmit}
        isLoading={isPending}
        submitText="Update Category"
      />
    </GlassModal>
  );
};
