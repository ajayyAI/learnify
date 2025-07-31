import { AdminTableSkeleton } from '@/components/global/admin-table-skeleton';

export default function FeedbackLoading() {
  return (
    <AdminTableSkeleton columnCount={7} rowCount={10} showAddButton={false} />
  );
}
