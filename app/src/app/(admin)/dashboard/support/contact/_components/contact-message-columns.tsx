'use client';

import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useMarkContactMessageAsRead } from '@/hooks/support';
import type { ContactMessage } from '@/types';
import type { ColumnDef } from '@tanstack/react-table';

import { Copy, Eye, Mail, MailOpen } from 'lucide-react';

import { DataTableColumnHeader } from '@/components/global/data-table/data-table-column-header';
import { DataTableRowActions } from '@/components/global/data-table/data-table-row-actions';
import { RelativeDate } from '@/components/global/date';

export const contactMessageColumns: ColumnDef<ContactMessage>[] = [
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
      const message = row.original;
      return (
        <div className="flex items-center gap-2">
          <div className="font-medium">{message.name}</div>
          {!message.isRead && (
            <div className="h-2 w-2 rounded-full bg-blue-500" />
          )}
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
    cell: ({ row }) => (
      <div className="text-muted-foreground">{row.getValue('email')}</div>
    ),
  },
  {
    accessorKey: 'message',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Message" />
    ),
    cell: ({ row }) => {
      const message = row.getValue('message') as string;
      const truncated =
        message.length > 100 ? `${message.slice(0, 100)}...` : message;

      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="max-w-[300px] cursor-help truncate">
                {truncated}
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-[400px] p-3">
              <p className="whitespace-pre-wrap text-sm">{message}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    },
  },
  {
    accessorKey: 'isRead',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => {
      const isRead = row.getValue('isRead') as boolean;
      return (
        <Badge variant={isRead ? 'secondary' : 'default'}>
          {isRead ? 'Read' : 'Unread'}
        </Badge>
      );
    },
  },
  {
    accessorKey: 'createdAt',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Received" />
    ),
    cell: ({ row }) => {
      return <RelativeDate date={row.getValue('createdAt')} />;
    },
  },
  {
    id: 'actions',
    cell: ({ row }) => {
      const message = row.original;
      const { mutate: markAsRead, isPending } = useMarkContactMessageAsRead();

      return (
        <DataTableRowActions
          row={row}
          actions={[
            {
              label: 'Copy ID',
              onClick: (data: ContactMessage) => {
                navigator.clipboard.writeText(data.id);
              },
              icon: <Copy className="h-4 w-4" />,
              showSeparatorAfter: true,
            },
            {
              label: 'Copy email',
              onClick: (data: ContactMessage) => {
                navigator.clipboard.writeText(data.email);
              },
              icon: <Mail className="h-4 w-4" />,
            },
            {
              label: message.isRead ? 'Already read' : 'Mark as read',
              onClick: (data: ContactMessage) => {
                if (!data.isRead) {
                  markAsRead(data.id);
                }
              },
              icon: message.isRead ? (
                <MailOpen className="h-4 w-4 text-muted-foreground" />
              ) : (
                <Eye className="h-4 w-4" />
              ),
              disabled: (data: ContactMessage) => data.isRead || isPending,
            },
          ]}
        />
      );
    },
  },
];
