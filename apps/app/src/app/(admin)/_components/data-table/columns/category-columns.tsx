'use client';

import { Badge } from '@learnify/design-system/components/ui/badge';
import { Checkbox } from '@learnify/design-system/components/ui/checkbox';
import type { ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { Book, Copy, Edit, Power } from 'lucide-react';

import { DataTableColumnHeader } from '../_components/data-table-column-header';
import { DataTableRowActions } from '../_components/data-table-row-actions';
import type { Category } from '../types';

export const categoryColumns: ColumnDef<Category>[] = [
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
    accessorKey: 'name',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Name" />
    ),
    cell: ({ row }) => (
      <div className="font-medium">{row.getValue('name')}</div>
    ),
    enableSorting: true,
    enableHiding: false,
  },
  {
    accessorKey: 'parentName',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Parent" />
    ),
    cell: ({ row }) => {
      const parentName = row.getValue('parentName') as string | null;
      return parentName ? (
        <div className="capitalize">{parentName}</div>
      ) : (
        <div className="text-muted-foreground text-sm">None</div>
      );
    },
  },
  {
    accessorKey: 'courseCount',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Courses" />
    ),
    cell: ({ row }) => {
      return (
        <div className="text-center font-medium">
          {row.getValue('courseCount')}
        </div>
      );
    },
  },
  {
    accessorKey: 'isActive',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => {
      const isActive = row.getValue('isActive') as boolean;

      return (
        <Badge variant={isActive ? 'default' : 'secondary'}>
          {isActive ? 'Active' : 'Inactive'}
        </Badge>
      );
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id));
    },
  },
  {
    accessorKey: 'createdAt',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Created" />
    ),
    cell: ({ row }) => {
      const date = new Date(row.getValue('createdAt'));
      return <div>{formatDistanceToNow(date, { addSuffix: true })}</div>;
    },
  },
  {
    id: 'actions',
    cell: ({ row }) => {
      const category = row.original;

      return (
        <DataTableRowActions
          row={row}
          actions={[
            {
              label: 'Copy ID',
              onClick: () => navigator.clipboard.writeText(category.id),
              icon: <Copy className="h-4 w-4" />,
              showSeparatorAfter: true,
            },
            {
              label: 'View courses',
              onClick: () =>
                window.open(
                  `/admin/categories/${category.id}/courses`,
                  '_blank'
                ),
              icon: <Book className="h-4 w-4" />,
            },
            {
              label: 'Edit category',
              onClick: () =>
                window.open(`/admin/categories/edit/${category.id}`, '_blank'),
              icon: <Edit className="h-4 w-4" />,
            },
            {
              label: category.isActive ? 'Deactivate' : 'Activate',
              onClick: () =>
                window.open(
                  `/admin/categories/toggle/${category.id}`,
                  '_blank'
                ),
              icon: <Power className="h-4 w-4" />,
            },
          ]}
        />
      );
    },
  },
];
