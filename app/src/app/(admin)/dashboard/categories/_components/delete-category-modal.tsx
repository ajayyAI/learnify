'use client';

import { ConfirmationDialog } from '@/components/global/dialog';
import { Button } from '@/components/ui/button';
import { useDeleteCategory } from '@/hooks/category';
import type { Category } from '@/types';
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
      <span className="font-medium">
        This category has {category.courseCount} course
        {category.courseCount === 1 ? '' : 's'} associated with it.
      </span>
    ) : null;

  return (
    <>
      <Button variant="ghost" size="icon" id={id} onClick={() => setOpen(true)}>
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
      <ConfirmationDialog
        open={open}
        onOpenChange={setOpen}
        title="Delete Category"
        description={`Are you sure you want to delete the category "${category.name}"?${warningMessage ? ` ${warningMessage}` : ''}`}
        icon={<Trash2 className="h-4 w-4" />}
        confirmLabel="Delete Category"
        confirmVariant="destructive"
        onConfirm={handleDelete}
        loading={isDeleting}
      />
    </>
  );
};
