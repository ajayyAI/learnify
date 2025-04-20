'use client';

import { Checkbox } from '@learnify/design-system/components/ui/checkbox';
import type { ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { Book, Copy, Edit, Trash2 } from 'lucide-react';

import { DataTableColumnHeader } from '@/components/global/data-table/data-table-column-header';
import { DataTableRowActions } from '@/components/global/data-table/data-table-row-actions';
import type { Category } from '@learnify/types';
import { DeleteCategoryModal } from './delete-category-modal';
import { EditCategoryModal } from './edit-category-modal';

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
    accessorKey: 'slug',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Slug" />
    ),
    cell: ({ row }) => <div>{row.getValue('slug')}</div>,
  },
  {
    accessorKey: 'parentId',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Parent" />
    ),
    cell: ({ row }) => {
      const parentId = row.getValue('parentId') as string | null;
      return parentId ? (
        <div className="capitalize">{parentId}</div>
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
        <div className="text-start font-medium">
          {row.getValue('courseCount')}
        </div>
      );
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
        <>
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
                    `/admin/dashboard/courses?categoryId=${category.id}`,
                    '_blank'
                  ),
                icon: <Book className="h-4 w-4" />,
              },
              {
                label: 'Edit category',
                onClick: () => {
                  // This action will be handled by the EditCategoryModal
                  const editButton = document.getElementById(
                    `edit-category-${category.id}`
                  );
                  if (editButton) {
                    editButton.click();
                  }
                },
                icon: <Edit className="h-4 w-4" />,
              },
              {
                label: 'Delete category',
                onClick: () => {
                  const deleteButton = document.getElementById(
                    `delete-category-${category.id}`
                  );
                  if (deleteButton) {
                    deleteButton.click();
                  }
                },
                icon: <Trash2 className="h-4 w-4 text-destructive" />,
              },
            ]}
          />
          <span className="hidden">
            <EditCategoryModal
              category={category}
              id={`edit-category-${category.id}`}
            />
            <DeleteCategoryModal
              category={category}
              id={`delete-category-${category.id}`}
            />
          </span>
        </>
      );
    },
  },
];
