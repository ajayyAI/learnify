'use client';

import { DataTable } from '@/components/global/data-table';
import { useCategories } from '@/hooks/category';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { AddCategoryModal } from './_components/add-category-modal';
import { categoryColumns } from './_components/category-columns';

const CategoriesPage = () => {
  const { data: categories, isLoading } = useCategories();

  return (
    <div className="mx-auto w-full max-w-[100rem] space-y-6 ">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-3xl">Categories</h1>
        <AddCategoryModal />
      </div>

      <div className="rounded-md border">
        {isLoading ? (
          <div className="space-y-4 p-8">
            <Skeleton className="h-8 w-full max-w-sm" />
            <Skeleton className="h-96 w-full" />
          </div>
        ) : (
          <DataTable
            columns={categoryColumns}
            data={categories || []}
            filterKey="name"
            filterPlaceholder="Filter categories..."
          />
        )}
      </div>
    </div>
  );
};

export default CategoriesPage;
