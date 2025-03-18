'use client';

import CategoryForm from '@/components/forms/categories';
import type { CategoryFormValues } from '@/components/forms/categories/schema';
import { GlassModal } from '@/components/global/glass-modal';
import { useAddCategory } from '@/hooks/category';
import { Button } from '@learnify/design-system/components/ui/button';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { FolderPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export const AddCategoryModal = () => {
  const router = useRouter();
  const { mutate, isPending } = useAddCategory();
  const [open, setOpen] = useState(false);

  const handleSubmit = (data: CategoryFormValues) => {
    mutate(
      {
        name: data.name,
        slug: data.slug,
        description: data.description || '',
        parentId: null,
      },
      {
        onSuccess: (response) => {
          if (response.success) {
            toast.success(`${data.name} has been created successfully`);
            router.refresh();
            setOpen(false);
          } else {
            toast.error('Failed to create category');
          }
        },
        onError: () => {
          toast.error('Error creating category');
        },
      }
    );
  };

  return (
    <GlassModal
      trigger={
        <Button>
          <FolderPlus className="mr-2 h-4 w-4" />
          Add Category
        </Button>
      }
      title="Add Category"
      description="Create a new category for organizing courses."
      open={open}
      onOpenChange={setOpen}
    >
      <CategoryForm
        onSubmit={handleSubmit}
        isLoading={isPending}
        submitText="Create Category"
      />
    </GlassModal>
  );
};
