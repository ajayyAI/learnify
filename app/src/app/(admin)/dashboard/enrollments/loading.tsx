import { AdminTableSkeleton } from '@/components/global/skeltons';

export default function EnrollmentsLoading() {
  return (
    <AdminTableSkeleton columnCount={7} rowCount={10} showAddButton={false} />
  );
}
