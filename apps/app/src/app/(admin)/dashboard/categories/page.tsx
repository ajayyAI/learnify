'use client';

import { DataTable } from '@/app/(admin)/_components/data-table';
import { categoryColumns } from '@/app/(admin)/_components/data-table/columns/category-columns';
import { useCategoriesTable } from '@/hooks/dashboard';
import { Button } from '@learnify/design-system/components/ui/button';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { FolderPlus } from 'lucide-react';

const CategoriesPage = () => {
  const { data: categories, isLoading } = useCategoriesTable();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-3xl">Categories</h1>
        <Button>
          <FolderPlus className="mr-2 h-4 w-4" />
          Add Category
        </Button>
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
