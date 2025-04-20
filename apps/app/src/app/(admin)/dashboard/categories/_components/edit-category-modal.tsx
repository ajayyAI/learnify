'use client';

import CategoryForm from '@/components/forms/category';
import { GlassModal } from '@/components/global/glass-modal';
import { useEditCategory } from '@/hooks/category';
import { Button } from '@learnify/design-system/components/ui/button';
import type { Category } from '@learnify/types';
import { Edit } from 'lucide-react';
import { useState } from 'react';

type EditCategoryModalProps = {
  category: Category;
  id?: string;
};

export const EditCategoryModal = ({ category, id }: EditCategoryModalProps) => {
  const [open, setOpen] = useState(false);
  const { handleSubmit, isPending } = useEditCategory({
    category,
    onSuccess: () => setOpen(false),
  });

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
