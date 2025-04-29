import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@learnify/design-system/components/ui/sheet';
import { cn } from '@learnify/design-system/lib/utils';
import type * as React from 'react';

type GlassSheetProps = {
  children: React.ReactNode;
  trigger: React.ReactNode;
  className?: string;
  triggerClass?: string;
  description?: string;
  title?: string;
};

const GlassSheet = ({
  children,
  trigger,
  className,
  triggerClass,
  description,
  title,
}: GlassSheetProps) => {
  return (
    <Sheet>
      <SheetTrigger className={cn(triggerClass)} asChild>
        {trigger}
      </SheetTrigger>
      <SheetContent
        side="top"
        className={cn(
          'slide-in-from-top fixed inset-x-0 top-0 z-50 animate-in duration-200 ease-out',
          'rounded-b-lg border border-gray-700 bg-themeBlack bg-opacity-95 p-6 shadow-xl backdrop-blur-lg',
          className
        )}
      >
        {/* Drag handle */}
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-gray-600/50" />

        {/* Header */}
        <SheetTitle className="sr-only">{title}</SheetTitle>
        {description && (
          <SheetDescription className="sr-only">{description}</SheetDescription>
        )}
        {children}
      </SheetContent>
    </Sheet>
  );
};

export default GlassSheet;
