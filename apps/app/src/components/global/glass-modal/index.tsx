import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@learnify/design-system/components/ui/dialog';
import { cn } from '@learnify/design-system/lib/utils';
import type * as React from 'react';

type GlassModalProps = {
  trigger: React.JSX.Element;
  children: React.ReactNode;
  title: string;
  description: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

export const GlassModal = ({
  trigger,
  children,
  title,
  description,
  open,
  onOpenChange,
  className,
}: GlassModalProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        className={cn(
          'backdrop--blur__safari border-themeGray bg-themeGray bg-opacity-20 bg-clip-padding p-4 backdrop-blur-3xl backdrop-filter sm:p-6 md:max-w-3xl md:p-8 lg:max-w-4xl lg:p-10',
          className
        )}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
};
