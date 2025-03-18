'use client';

import { DataTableColumnHeader } from '@/components/global/data-table/data-table-column-header';
import { DataTableRowActions } from '@/components/global/data-table/data-table-row-actions';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Checkbox } from '@learnify/design-system/components/ui/checkbox';
import type { User } from '@learnify/types';
import type { ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { Copy, Mail, ShieldCheck, UserCog, UserX } from 'lucide-react';

export const userColumns: ColumnDef<User>[] = [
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
    cell: ({ row }) => {
      const user = row.original;
      const initials = user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase();

      return (
        <div className="flex items-center gap-2">
          <Avatar className="h-8 w-8">
            <AvatarImage src={user.image || ''} alt={user.name} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="font-medium">{user.name}</div>
        </div>
      );
    },
    enableSorting: true,
    enableHiding: false,
  },
  {
    accessorKey: 'email',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Email" />
    ),
    cell: ({ row }) => <div>{row.getValue('email')}</div>,
  },
  {
    accessorKey: 'role',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Role" />
    ),
    cell: ({ row }) => {
      const role = row.getValue('role') as string;

      const getRoleVariant = (
        role: string
      ): 'default' | 'secondary' | 'destructive' | 'outline' => {
        switch (role) {
          case 'ADMIN':
            return 'outline';
          case 'INSTRUCTOR':
            return 'default';
          case 'STUDENT':
            return 'secondary';
          default:
            return 'secondary';
        }
      };

      return <Badge variant={getRoleVariant(role)}>{role.toLowerCase()}</Badge>;
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id));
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
        <Badge variant={isActive ? 'outline' : 'secondary'}>
          {isActive ? 'Active' : 'Inactive'}
        </Badge>
      );
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id));
    },
  },
  {
    accessorKey: 'emailVerified',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Verified" />
    ),
    cell: ({ row }) => {
      const isVerified = row.getValue('emailVerified') as boolean;

      return (
        <Badge variant={isVerified ? 'default' : 'secondary'}>
          {isVerified ? 'Verified' : 'Unverified'}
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
      <DataTableColumnHeader column={column} title="Joined" />
    ),
    cell: ({ row }) => {
      const date = new Date(row.getValue('createdAt'));
      return <div>{formatDistanceToNow(date, { addSuffix: true })}</div>;
    },
  },
  {
    id: 'actions',
    cell: ({ row }) => {
      const user = row.original;

      return (
        <DataTableRowActions
          row={row}
          actions={[
            {
              label: 'Copy ID',
              onClick: () => navigator.clipboard.writeText(user.id),
              icon: <Copy className="h-4 w-4" />,
              showSeparatorAfter: true,
            },
            {
              label: 'Send email',
              onClick: () => window.open(`mailto:${user.email}`, '_blank'),
              icon: <Mail className="h-4 w-4" />,
            },
            {
              label: 'Edit user',
              onClick: () =>
                window.open(`/admin/users/edit/${user.id}`, '_blank'),
              icon: <UserCog className="h-4 w-4" />,
            },
            {
              label: 'Manage permissions',
              onClick: () =>
                window.open(`/admin/users/${user.id}/permissions`, '_blank'),
              icon: <ShieldCheck className="h-4 w-4" />,
            },
            {
              label: user.isActive ? 'Deactivate user' : 'Activate user',
              onClick: () =>
                window.open(`/admin/users/toggle/${user.id}`, '_blank'),
              icon: <UserX className="h-4 w-4" />,
            },
          ]}
        />
      );
    },
  },
];
