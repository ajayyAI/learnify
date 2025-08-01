'use client';

import { DataTableColumnHeader } from '@/components/global/data-table/data-table-column-header';
import { DataTableRowActions } from '@/components/global/data-table/data-table-row-actions';
import { RelativeDate } from '@/components/global/date';
import { ConfirmationDialog } from '@/components/global/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  useDeleteReviewAdmin,
  useUpdateReviewVisibility,
} from '@/hooks/review';
import type { Review } from '@/types';
import type { ColumnDef, Row } from '@tanstack/react-table';
import {
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Mail,
  Star,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';

const getRatingColor = (rating: number) => {
  if (rating >= 4) return 'text-green-600';
  if (rating >= 3) return 'text-yellow-600';
  return 'text-red-600';
};

const getVisibilityVariant = (isVisible: boolean) => {
  return isVisible ? 'default' : 'secondary';
};

export const reviewColumns: ColumnDef<Review>[] = [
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
    id: 'userName',
    accessorFn: (row) => row.user.name,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="User" />
    ),
    cell: ({ row }) => {
      const review = row.original;
      const user = review.user;
      const initials = user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase();

      return (
        <div className="flex items-center gap-2">
          <Avatar className="h-8 w-8">
            <AvatarImage src={user.image || undefined} alt={user.name} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div>
            <div className="font-medium">{user.name}</div>
            <div className="text-muted-foreground text-sm">{user.email}</div>
          </div>
        </div>
      );
    },
    enableSorting: true,
    enableHiding: false,
  },
  {
    id: 'courseTitle',
    accessorFn: (row) => row.course.title,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Course" />
    ),
    cell: ({ row }) => {
      const course = row.original.course;
      return (
        <div className="max-w-[200px]">
          <div className="truncate font-medium">{course.title}</div>
          <div className="text-muted-foreground text-sm">ID: {course.id}</div>
        </div>
      );
    },
    enableSorting: true,
  },
  {
    accessorKey: 'ratingValue',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Rating" />
    ),
    cell: ({ row }) => {
      const rating = row.getValue('ratingValue') as number;
      return (
        <div className="flex items-center gap-1">
          <Star className={`h-4 w-4 fill-current ${getRatingColor(rating)}`} />
          <span className={`font-medium ${getRatingColor(rating)}`}>
            {rating}
          </span>
        </div>
      );
    },
    enableSorting: true,
  },
  {
    accessorKey: 'reviewText',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Review" />
    ),
    cell: ({ row }) => {
      const reviewText = row.getValue('reviewText') as string | undefined;

      if (!reviewText) {
        return (
          <span className="text-muted-foreground italic">No review text</span>
        );
      }

      const truncated =
        reviewText.length > 100 ? `${reviewText.slice(0, 100)}...` : reviewText;

      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="max-w-[300px] cursor-help">
                <p className="truncate">{truncated}</p>
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-[400px] p-3">
              <p className="whitespace-pre-wrap text-sm">{reviewText}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    },
  },
  {
    accessorKey: 'isVisible',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => {
      const isVisible = row.getValue('isVisible') as boolean;
      return (
        <Badge variant={getVisibilityVariant(isVisible)}>
          {isVisible ? 'Visible' : 'Hidden'}
        </Badge>
      );
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id));
    },
  },
  {
    accessorKey: 'helpfulCount',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Helpful" />
    ),
    cell: ({ row }) => {
      const helpfulCount = row.getValue('helpfulCount') as number;
      return (
        <div className="text-center">
          <span className="font-medium">{helpfulCount}</span>
        </div>
      );
    },
    enableSorting: true,
  },
  {
    accessorKey: 'createdAt',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Created" />
    ),
    cell: ({ row }) => {
      return <RelativeDate date={row.getValue('createdAt')} />;
    },
    enableSorting: true,
  },
  {
    id: 'actions',
    cell: ({ row }) => {
      const review = row.original;
      return <ReviewRowActions review={review} row={row} />;
    },
  },
];

interface ReviewRowActionsProps {
  review: Review;
  row: Row<Review>;
}

const ReviewRowActions = ({ review, row }: ReviewRowActionsProps) => {
  const [isVisibilityConfirmOpen, setIsVisibilityConfirmOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  const updateVisibility = useUpdateReviewVisibility();
  const deleteReview = useDeleteReviewAdmin();

  const handleToggleVisibility = () => {
    setIsVisibilityConfirmOpen(false);
    updateVisibility.mutate({
      reviewId: review.id,
      data: { isVisible: !review.isVisible },
    });
  };

  const handleDeleteReview = () => {
    setIsDeleteConfirmOpen(false);
    deleteReview.mutate(review.id);
  };

  return (
    <>
      <DataTableRowActions
        row={row}
        actions={[
          {
            label: 'Copy ID',
            onClick: () => navigator.clipboard.writeText(review.id),
            icon: <Copy className="h-4 w-4" />,
            showSeparatorAfter: true,
          },
          {
            label: 'Copy user email',
            onClick: () => navigator.clipboard.writeText(review.user.email),
            icon: <Mail className="h-4 w-4" />,
          },
          {
            label: 'View course',
            onClick: () =>
              window.open(`/courses/${review.course.slug}`, '_blank'),
            icon: <ExternalLink className="h-4 w-4" />,
            showSeparatorAfter: true,
          },
          {
            label: review.isVisible ? 'Hide review' : 'Show review',
            onClick: () => setIsVisibilityConfirmOpen(true),
            icon: review.isVisible ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            ),
          },
          {
            label: 'Delete review',
            onClick: () => setIsDeleteConfirmOpen(true),
            icon: <Trash2 className="h-4 w-4" />,
          },
        ]}
      />

      <ConfirmationDialog
        open={isVisibilityConfirmOpen}
        onOpenChange={setIsVisibilityConfirmOpen}
        title={`${review.isVisible ? 'Hide' : 'Show'} Review`}
        description={
          review.isVisible
            ? 'Are you sure you want to hide this review? It will no longer be visible to users on the course page.'
            : 'Are you sure you want to show this review? It will become visible to users on the course page.'
        }
        icon={
          review.isVisible ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )
        }
        confirmLabel={review.isVisible ? 'Hide' : 'Show'}
        confirmVariant={review.isVisible ? 'destructive' : 'default'}
        onConfirm={handleToggleVisibility}
        loading={updateVisibility.isPending}
      />

      <ConfirmationDialog
        open={isDeleteConfirmOpen}
        onOpenChange={setIsDeleteConfirmOpen}
        title="Delete Review"
        description={`Are you sure you want to permanently delete this review by ${review.user.name}? This action cannot be undone.`}
        icon={<Trash2 className="h-4 w-4" />}
        confirmLabel="Delete"
        confirmVariant="destructive"
        onConfirm={handleDeleteReview}
        loading={deleteReview.isPending}
      />
    </>
  );
};
