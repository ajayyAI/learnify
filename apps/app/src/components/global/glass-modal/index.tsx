import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@learnify/design-system/components/ui/dialog';
import type * as React from 'react';

type GlassModalProps = {
  trigger: React.JSX.Element;
  children: React.ReactNode;
  title: string;
  description: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export const GlassModal = ({
  trigger,
  children,
  title,
  description,
  open,
  onOpenChange,
}: GlassModalProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="backdrop--blur__safari border-themeGray bg-themeGray bg-opacity-20 bg-clip-padding backdrop-blur-3xl backdrop-filter">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
};
