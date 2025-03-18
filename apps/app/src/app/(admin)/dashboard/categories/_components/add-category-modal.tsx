'use client';

import CategoryForm from '@/components/forms/category';
import { GlassModal } from '@/components/global/glass-modal';
import { useAddCategory } from '@/hooks/category';
import { Button } from '@learnify/design-system/components/ui/button';
import { FolderPlus } from 'lucide-react';
import { useState } from 'react';

export const AddCategoryModal = () => {
  const [open, setOpen] = useState(false);
  const { handleSubmit, isPending } = useAddCategory({
    onSuccess: () => setOpen(false),
  });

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
