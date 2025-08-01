'use client';

import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useMarkFeedbackAsRead } from '@/hooks/support';
import type { Feedback } from '@/types';
import type { ColumnDef } from '@tanstack/react-table';

import { Copy, Eye, Info, Mail, MailOpen } from 'lucide-react';
import type React from 'react';

import { DataTableColumnHeader } from '@/components/global/data-table/data-table-column-header';
import { DataTableRowActions } from '@/components/global/data-table/data-table-row-actions';
import { RelativeDate } from '@/components/global/date';

const getSentimentColor = (sentiment?: string) => {
  switch (sentiment?.toLowerCase()) {
    case 'positive':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'negative':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'neutral':
      return 'bg-gray-100 text-gray-800 border-gray-200';
    default:
      return 'bg-gray-100 text-gray-600 border-gray-200';
  }
};

export const feedbackColumns: ColumnDef<Feedback>[] = [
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
      const feedback = row.original;
      const name = feedback.name || 'Anonymous';
      return (
        <div className="flex items-center gap-2">
          <div
            className={`font-medium ${feedback.name ? '' : 'text-muted-foreground italic'}`}
          >
            {name}
          </div>
          {!feedback.isRead && (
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
    accessorKey: 'sentiment',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Sentiment" />
    ),
    cell: ({ row }) => {
      const sentiment = row.getValue('sentiment') as string | undefined;
      if (!sentiment) {
        return <span className="text-muted-foreground text-sm">-</span>;
      }

      return (
        <Badge variant="outline" className={getSentimentColor(sentiment)}>
          {sentiment.charAt(0).toUpperCase() + sentiment.slice(1)}
        </Badge>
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
      <DataTableColumnHeader column={column} title="Submitted" />
    ),
    cell: ({ row }) => {
      return <RelativeDate date={row.getValue('createdAt')} />;
    },
  },
  {
    id: 'actions',
    cell: ({ row }) => {
      const feedback = row.original;
      const { mutate: markAsRead, isPending } = useMarkFeedbackAsRead();

      const actions: Array<{
        label: string;
        onClick: (data: Feedback) => void;
        icon: React.ReactNode;
        showSeparatorAfter?: boolean;
        disabled?: (data: Feedback) => boolean;
      }> = [
        {
          label: 'Copy ID',
          onClick: (data: Feedback) => {
            navigator.clipboard.writeText(data.id);
          },
          icon: <Copy className="h-4 w-4" />,
          showSeparatorAfter: true,
        },
        {
          label: 'Copy email',
          onClick: (data: Feedback) => {
            navigator.clipboard.writeText(data.email);
          },
          icon: <Mail className="h-4 w-4" />,
        },
      ];

      // Add metadata action if metadata exists
      if (
        feedback.metadata &&
        (feedback.metadata.url || feedback.metadata.timestamp)
      ) {
        actions.push({
          label: 'View metadata',
          onClick: (data: Feedback) => {
            const metadataStr = JSON.stringify(data.metadata, null, 2);
            navigator.clipboard.writeText(metadataStr);
            // You could also show a modal here instead
          },
          icon: <Info className="h-4 w-4" />,
        });
      }

      actions.push({
        label: feedback.isRead ? 'Already read' : 'Mark as read',
        onClick: (data: Feedback) => {
          if (!data.isRead) {
            markAsRead(data.id);
          }
        },
        icon: feedback.isRead ? (
          <MailOpen className="h-4 w-4 text-muted-foreground" />
        ) : (
          <Eye className="h-4 w-4" />
        ),
        disabled: (data: Feedback) => data.isRead || isPending,
      });

      return <DataTableRowActions row={row} actions={actions} />;
    },
  },
];
