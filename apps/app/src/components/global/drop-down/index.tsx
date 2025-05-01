'use client';

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@learnify/design-system/components/ui/popover';
import { Separator } from '@learnify/design-system/components/ui/separator';
import { cn } from '@learnify/design-system/lib/utils';
import type { JSX } from 'react';
import type * as React from 'react';

type DropDownProps = {
  title: string;
  trigger: JSX.Element;
  children: React.ReactNode;
  ref?: React.RefObject<HTMLButtonElement>;
  className?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export const DropDown = ({
  trigger,
  title,
  children,
  ref,
  className,
  open,
  onOpenChange,
}: DropDownProps) => {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild ref={ref}>
        {trigger}
      </PopoverTrigger>
      <PopoverContent
        className={cn(
          'backdrop--blur__safari fade-in-0 zoom-in-95 w-72 animate-in items-start rounded-xl border-gray-700/50 bg-themeBlack bg-clip-padding p-3 shadow-lg backdrop-blur-4xl backdrop-filter transition-all duration-200',
          className
        )}
        align="end"
        sideOffset={8}
      >
        <h4 className="mb-2 px-2 font-medium text-gray-200 text-sm">{title}</h4>
        <Separator className="mb-3 bg-gray-700/30" />
        <div className="max-h-[calc(100vh-200px)] overflow-y-auto px-1 py-1">
          {children}
        </div>
      </PopoverContent>
    </Popover>
  );
};
