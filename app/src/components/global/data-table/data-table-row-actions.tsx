'use client';

import type { Row } from '@tanstack/react-table';
import { MoreHorizontal } from 'lucide-react';
import { Fragment } from 'react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { TableRowAction } from './types';

interface DataTableRowActionsProps<TData> {
  row: Row<TData>;
  actions: TableRowAction<TData>[];
}

export function DataTableRowActions<TData>({
  row,
  actions,
}: DataTableRowActionsProps<TData>) {
  const getTooltipText = (action: TableRowAction<TData>) => {
    if (!action.tooltip) return undefined;
    return typeof action.tooltip === 'function'
      ? action.tooltip(row.original)
      : action.tooltip;
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <span className="sr-only">Open menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Actions</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {actions.map((action, index) => {
          const tooltipText = getTooltipText(action);
          const isDisabled = action.disabled?.(row.original);

          const menuItem = (
            <DropdownMenuItem
              onClick={() => !isDisabled && action.onClick(row.original)}
              disabled={isDisabled}
              className={`flex items-center ${
                action.variant === 'destructive'
                  ? 'text-destructive focus:text-destructive'
                  : ''
              }`}
            >
              {action.icon && <span className="mr-2">{action.icon}</span>}
              {action.label}
            </DropdownMenuItem>
          );

          return (
            <Fragment key={`action-${index}`}>
              {tooltipText && isDisabled ? (
                <Tooltip>
                  <TooltipTrigger asChild>{menuItem}</TooltipTrigger>
                  <TooltipContent>
                    <p>{tooltipText}</p>
                  </TooltipContent>
                </Tooltip>
              ) : (
                menuItem
              )}
              {action.showSeparatorAfter && <DropdownMenuSeparator />}
            </Fragment>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
