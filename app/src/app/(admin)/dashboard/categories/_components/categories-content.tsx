'use client';

import { AdminTableSkeleton } from '@/components/global/admin-table-skeleton';
import { DataTable } from '@/components/global/data-table';
import { useCategories } from '@/hooks/category';
import { AddCategoryModal } from './add-category-modal';
import { categoryColumns } from './category-columns';

export function CategoriesContent() {
  const { data: categories, isLoading } = useCategories();

  // Show skeleton while initial loading
  if (isLoading && !categories) {
    return (
      <AdminTableSkeleton columnCount={5} rowCount={10} showAddButton={true} />
    );
  }

  return (
    <div className="mx-auto w-full max-w-[100rem] space-y-6 p-4 md:p-6">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-2xl md:text-3xl">Categories</h1>
        <AddCategoryModal />
      </div>

      <DataTable
        columns={categoryColumns}
        data={categories || []}
        isLoading={false}
        filter={{
          key: 'name',
          placeholder: 'Filter categories...',
        }}
        enableRowSelection={true}
        emptyStateMessage="No categories found. Create your first category to get started."
      />
    </div>
  );
}
