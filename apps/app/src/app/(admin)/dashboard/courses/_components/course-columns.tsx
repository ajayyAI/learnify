'use client';

import { Badge } from '@learnify/design-system/components/ui/badge';
import { Checkbox } from '@learnify/design-system/components/ui/checkbox';
import type { ColumnDef } from '@tanstack/react-table';
import { format, formatDistanceToNow } from 'date-fns';
import { BarChart2, Copy, Edit, ExternalLink } from 'lucide-react';

import { DataTableColumnHeader } from '@/components/global/data-table/data-table-column-header';
import { DataTableRowActions } from '@/components/global/data-table/data-table-row-actions';
import type { Course } from '@learnify/types';

export const courseColumns: ColumnDef<Course>[] = [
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
    accessorKey: 'title',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Title" />
    ),
    cell: ({ row }) => (
      <div className="max-w-[250px] truncate font-medium">
        {row.getValue('title')}
      </div>
    ),
    enableSorting: true,
    enableHiding: false,
  },
  {
    accessorKey: 'categoryName',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Category" />
    ),
    cell: ({ row }) => (
      <div className="capitalize">{row.getValue('categoryName')}</div>
    ),
  },
  {
    accessorKey: 'level',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Level" />
    ),
    cell: ({ row }) => {
      const level = row.getValue('level');
      return (
        <div className="capitalize">
          {level
            ? typeof level === 'string'
              ? level.replace('_', ' ').toLowerCase()
              : String(level).toLowerCase()
            : 'Unknown'}
        </div>
      );
    },
  },
  {
    accessorKey: 'price',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Price" />
    ),
    cell: ({ row }) => {
      const price = Number.parseFloat(row.getValue('price') as string);
      const salePrice = row.original.salePrice
        ? Number.parseFloat(row.original.salePrice.toString())
        : null;

      const now = new Date();
      const salePriceEndDate = row.original.salePriceEndDate
        ? new Date(row.original.salePriceEndDate)
        : null;

      const isSaleActive =
        salePrice !== null && (!salePriceEndDate || salePriceEndDate > now);

      const finalPrice = isSaleActive ? salePrice : price;

      return (
        <div className="font-medium">
          {isSaleActive && (
            <span className="mr-2 text-muted-foreground text-xs line-through">
              ₹{price.toLocaleString()}
            </span>
          )}
          <span
            className={isSaleActive ? 'font-semibold text-emerald-600' : ''}
          >
            ₹{finalPrice?.toLocaleString()}
          </span>
        </div>
      );
    },
  },
  {
    accessorKey: 'status',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => {
      const status = row.getValue('status') as string;

      const getVariant = (
        status: string
      ): 'default' | 'secondary' | 'destructive' | 'outline' => {
        switch (status) {
          case 'PUBLISHED':
            return 'default';
          case 'DRAFT':
            return 'secondary';
          case 'ARCHIVED':
            return 'outline';
          default:
            return 'secondary';
        }
      };

      return <Badge variant={getVariant(status)}>{status.toLowerCase()}</Badge>;
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id));
    },
  },
  {
    accessorKey: 'enrollmentCount',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Enrollments" />
    ),
    cell: ({ row }) => (
      <div className="text-center font-medium">
        {row.getValue('enrollmentCount')}
      </div>
    ),
  },
  {
    accessorKey: 'instructorName',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Instructor" />
    ),
    cell: ({ row }) => <div>{row.getValue('instructorName')}</div>,
  },
  {
    accessorKey: 'publishedAt',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Published" />
    ),
    cell: ({ row }) => {
      const publishedAt = row.getValue('publishedAt') as string | null;

      if (!publishedAt) {
        return (
          <div className="text-muted-foreground text-sm">Not published</div>
        );
      }

      const date = new Date(publishedAt);
      return (
        <div className="flex flex-col">
          <span>{formatDistanceToNow(date, { addSuffix: true })}</span>
          <span className="text-muted-foreground text-xs">
            {format(date, 'PPP')}
          </span>
        </div>
      );
    },
  },
  {
    id: 'actions',
    cell: ({ row }) => {
      const course = row.original;

      return (
        <DataTableRowActions
          row={row}
          actions={[
            {
              label: 'Copy ID',
              onClick: () => navigator.clipboard.writeText(course.id),
              icon: <Copy className="h-4 w-4" />,
              showSeparatorAfter: true,
            },
            {
              label: 'View course',
              onClick: () => window.open(`/courses/${course.slug}`, '_blank'),
              icon: <ExternalLink className="h-4 w-4" />,
            },
            {
              label: 'Edit course',
              onClick: () =>
                window.open(`/admin/courses/edit/${course.id}`, '_blank'),
              icon: <Edit className="h-4 w-4" />,
            },
            {
              label: 'View analytics',
              onClick: () =>
                window.open(`/admin/courses/${course.id}/analytics`, '_blank'),
              icon: <BarChart2 className="h-4 w-4" />,
            },
          ]}
        />
      );
    },
  },
];
