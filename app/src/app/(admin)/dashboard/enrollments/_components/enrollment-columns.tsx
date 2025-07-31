'use client';

import { DataTableColumnHeader } from '@/components/global/data-table/data-table-column-header';
import { DataTableRowActions } from '@/components/global/data-table/data-table-row-actions';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import type { EnrolledCourseWithDetails } from '@/types';
import type { EnrollmentStatus } from '@/types';
import type { ColumnDef } from '@tanstack/react-table';
import { format, formatDistanceToNow } from 'date-fns';
import { Copy, CreditCard } from 'lucide-react';
import { RefundEnrollmentModal } from './refund-enrollment-modal';

export interface ApiPaginationMeta {
  totalItems: number;
  currentPage: number;
  itemsPerPage: number;
  totalPages: number;
}

export type EnrollmentData = Readonly<EnrolledCourseWithDetails>;

function getEnrollmentStatusVariant(status: EnrollmentStatus) {
  switch (status) {
    case 'ACTIVE':
      return 'default';
    case 'COMPLETED':
      return 'secondary';
    case 'CANCELED':
      return 'destructive';
    case 'PENDING':
      return 'outline';
    default:
      return 'default';
  }
}

const formatDateDistance = (
  dateInput: Date | string | null | undefined
): string => {
  if (!dateInput) return 'N/A';
  try {
    return formatDistanceToNow(new Date(dateInput), { addSuffix: true });
  } catch {
    return 'Invalid date';
  }
};

const formatDateAbsolute = (
  dateInput: Date | string | null | undefined,
  fallback = 'N/A'
): string => {
  if (!dateInput) return fallback;
  try {
    return format(new Date(dateInput), 'PP');
  } catch {
    return 'Invalid date';
  }
};

export const enrollmentColumns: ColumnDef<EnrollmentData>[] = [
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'course.title',
    id: 'course.title',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Course" />
    ),
    cell: ({ row }) => {
      const enrollment = row.original;
      return (
        <div className="font-medium">{enrollment.course?.title ?? 'N/A'}</div>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: 'user.name',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="User Name" />
    ),
    cell: ({ row }) => <div>{row.original.user?.name || 'N/A'}</div>,
    enableSorting: false,
  },
  {
    accessorKey: 'status',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => {
      const status = row.original.status as EnrollmentStatus;
      return (
        <Badge variant={getEnrollmentStatusVariant(status)}>
          {status.toLowerCase().replace('_', ' ')}
        </Badge>
      );
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id));
    },
    enableSorting: true,
  },
  {
    accessorKey: 'progressPercentage',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Progress" />
    ),
    cell: ({ row }) => {
      const progress = row.original.progressPercentage;
      return <div>{`${Math.round(progress)}%`}</div>;
    },
    enableSorting: true,
  },
  {
    accessorKey: 'enrolledAt',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Enrolled" />
    ),
    cell: ({ row }) => formatDateDistance(row.original.enrolledAt),
    enableSorting: true,
  },
  {
    accessorKey: 'lastAccessedAt',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Last Accessed" />
    ),
    cell: ({ row }) => formatDateDistance(row.original.lastAccessedAt),
    enableSorting: true,
  },
  {
    accessorKey: 'completedAt',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Completed" />
    ),
    cell: ({ row }) =>
      formatDateAbsolute(row.original.completedAt, 'Not Completed'),
    enableSorting: true,
  },
  {
    id: 'actions',
    cell: ({ row }) => {
      const enrollment = row.original;
      const refundModalId = `refund-enrollment-${enrollment.id}`;

      return (
        <>
          <RefundEnrollmentModal enrollment={enrollment} id={refundModalId} />
          <DataTableRowActions
            row={row}
            actions={[
              {
                label: 'Copy Enrollment ID',
                onClick: () => navigator.clipboard.writeText(enrollment.id),
                icon: <Copy className="h-4 w-4" />,
              },
              {
                label: 'Issue Refund',
                onClick: () => {
                  const refundButton = document.getElementById(refundModalId);
                  if (refundButton) {
                    refundButton.click();
                  }
                },
                icon: <CreditCard className="h-4 w-4" />,
                disabled: (data) => {
                  // Check if payment exists and enrollment is not already canceled
                  const hasPayment = !!data.payment?.id;
                  const isCanceled = data.status === 'CANCELED';
                  const _isCompleted = data.status === 'COMPLETED';

                  return !hasPayment || isCanceled;
                },
                tooltip: (data) => {
                  if (!data.payment?.id)
                    return 'No payment information available';
                  if (data.status === 'CANCELED')
                    return 'Enrollment already canceled';
                  return 'Issue refund for this enrollment';
                },
              },
            ]}
          />
        </>
      );
    },
  },
];
