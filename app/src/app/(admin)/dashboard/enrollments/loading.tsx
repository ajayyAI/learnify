import { AdminTableSkeleton } from '@/components/global/admin-table-skeleton';

export default function EnrollmentsLoading() {
  return (
    <AdminTableSkeleton columnCount={7} rowCount={10} showAddButton={false} />
  );
}
