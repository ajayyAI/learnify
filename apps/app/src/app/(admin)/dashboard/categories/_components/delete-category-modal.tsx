'use client';

import { GlassModal } from '@/components/global/glass-modal';
import { useDeleteCategory } from '@/hooks/category';
import { Button } from '@learnify/design-system/components/ui/button';
import type { Category } from '@learnify/types';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';

type DeleteCategoryModalProps = {
  category: Category;
  id?: string;
};

/**
 * Modal for confirming category deletion
 */
export const DeleteCategoryModal = ({
  category,
  id,
}: Readonly<DeleteCategoryModalProps>) => {
  const [open, setOpen] = useState(false);
  const { deleteCategory, isDeleting } = useDeleteCategory({
    onSuccess: () => setOpen(false),
  });

  const handleDelete = () => {
    deleteCategory(category.id);
  };

  const warningMessage =
    category.courseCount > 0 ? (
      <span className="mt-2 block font-medium text-destructive">
        Warning: This category has {category.courseCount} course
        {category.courseCount === 1 ? '' : 's'} associated with it.
      </span>
    ) : null;

  return (
    <GlassModal
      trigger={
        <Button variant="ghost" size="icon" id={id}>
          <Trash2 className="h-4 w-4" style={{ color: 'var(--destructive)' }} />
        </Button>
      }
      title="Delete Category"
      description={`Are you sure you want to delete the category "${category.name}"?`}
      open={open}
      onOpenChange={setOpen}
    >
      {warningMessage}
      <div className="mt-6 flex justify-end gap-4">
        <Button
          variant="outline"
          onClick={() => setOpen(false)}
          disabled={isDeleting}
        >
          Cancel
        </Button>
        <Button
          variant="destructive"
          onClick={handleDelete}
          disabled={isDeleting}
        >
          {isDeleting ? 'Deleting...' : 'Delete Category'}
        </Button>
      </div>
    </GlassModal>
  );
};
