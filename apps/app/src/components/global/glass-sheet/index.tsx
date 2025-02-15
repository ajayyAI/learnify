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
        className={cn(
          'backdrop--blur__safari border-themeGray bg-themeGray bg-opacity-20 bg-clip-padding backdrop-blur-3xl backdrop-filter',
          className
        )}
      >
        <SheetTitle className={cn('sr-only')}>{title}</SheetTitle>
        <SheetDescription className={cn('sr-only')}>
          {description}
        </SheetDescription>
        {children}
      </SheetContent>
    </Sheet>
  );
};

export default GlassSheet;
