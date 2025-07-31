import { AdminTableSkeleton } from '@/components/global/admin-table-skeleton';

export default function ContactMessagesLoading() {
  return (
    <AdminTableSkeleton columnCount={6} rowCount={10} showAddButton={false} />
  );
}
