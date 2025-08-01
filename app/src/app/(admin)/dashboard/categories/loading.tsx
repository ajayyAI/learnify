import { AdminTableSkeleton } from '@/components/global/skeltons';

export default function CategoriesLoading() {
  return (
    <AdminTableSkeleton columnCount={5} rowCount={10} showAddButton={true} />
  );
}
