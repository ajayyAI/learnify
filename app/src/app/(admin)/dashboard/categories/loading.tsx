import { AdminTableSkeleton } from '@/components/global/admin-table-skeleton';

export default function CategoriesLoading() {
  return (
    <AdminTableSkeleton columnCount={5} rowCount={10} showAddButton={true} />
  );
}
