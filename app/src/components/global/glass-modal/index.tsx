import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type React from 'react';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

export interface ModalProps {
  /** Trigger element that opens the modal */
  trigger: React.ReactElement;
  /** Modal content */
  children: React.ReactNode;
  /** Modal title */
  title: string;
  /** Optional modal description */
  description?: string;
  /** Controlled open state */
  open?: boolean;
  /** Open state change handler */
  onOpenChange?: (open: boolean) => void;
  /** Modal size variant */
  size?: ModalSize;
  /** Additional CSS classes */
  className?: string;
  /** Whether the modal can be closed by clicking outside */
  closeOnOutsideClick?: boolean;
  /** Whether the modal can be closed with escape key */
  closeOnEscape?: boolean;
}

const sizeVariants: Record<ModalSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  full: 'max-w-[95vw] max-h-[95vh]',
};

export const GlassModal = ({
  trigger,
  children,
  title,
  description,
  open,
  onOpenChange,
  size = 'lg',
  className,
  closeOnOutsideClick = true,
  closeOnEscape = true,
}: ModalProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} modal={true}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        className={cn(
          // Apple-like design with glass morphism
          'border-border/50',
          'bg-background/95 backdrop-blur-xl',
          'shadow-2xl shadow-black/25',
          'rounded-2xl',
          // Responsive sizing
          sizeVariants[size],
          'w-[calc(100vw-2rem)] sm:w-full',
          'max-h-[90vh] overflow-y-auto',
          // Enhanced animations
          'duration-300 ease-out',
          className
        )}
        onPointerDownOutside={
          closeOnOutsideClick ? undefined : (e) => e.preventDefault()
        }
        onEscapeKeyDown={closeOnEscape ? undefined : (e) => e.preventDefault()}
      >
        <DialogHeader className="space-y-3">
          <DialogTitle
            className={cn(
              'font-semibold text-xl leading-tight tracking-tight',
              'text-foreground'
            )}
          >
            {title}
          </DialogTitle>
          {description && (
            <DialogDescription
              className={cn('text-sm leading-relaxed', 'text-muted-foreground')}
            >
              {description}
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="mt-6">{children}</div>
      </DialogContent>
    </Dialog>
  );
};
