import { AdminTableSkeleton } from '@/components/global/skeltons';

export default function CoursesLoading() {
  return (
    <AdminTableSkeleton columnCount={6} rowCount={10} showAddButton={true} />
  );
}
