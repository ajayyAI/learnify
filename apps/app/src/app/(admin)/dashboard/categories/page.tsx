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
            <div className="flex items-center justify-between">
              <Skeleton className="h-10 w-64 rounded-lg" />
              <Skeleton className="h-10 w-24 rounded-lg" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-12 w-full rounded-lg" />
              {[...new Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-lg" />
              ))}
            </div>
            <div className="flex items-center justify-between pt-4">
              <Skeleton className="h-8 w-32 rounded-lg" />
              <Skeleton className="h-8 w-48 rounded-lg" />
            </div>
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
