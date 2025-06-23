'use client';

import { cn } from '@/lib/utils';
import type React from 'react';

interface FormSectionProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
  action?: React.ReactNode;
  alignAction?: 'left' | 'right';
}

const FormSection: React.FC<FormSectionProps> = ({
  title,
  description,
  icon,
  children,
  className,
  headerClassName,
  contentClassName,
  action,
  alignAction = 'right',
}) => {
  return (
    <div className={cn('rounded-lg border bg-card p-6', className)}>
      <div
        className={cn('mb-6 flex items-start justify-between', headerClassName)}
      >
        <div className="flex items-start space-x-2">
          {icon && <div className="mt-1 text-primary">{icon}</div>}
          <div>
            <h2 className="font-semibold text-xl">{title}</h2>
            {description && (
              <p className="text-muted-foreground text-sm">{description}</p>
            )}
          </div>
        </div>
        {action && (
          <div
            className={cn(alignAction === 'left' ? 'order-first mr-4' : 'ml-4')}
          >
            {action}
          </div>
        )}
      </div>
      <div className={cn('space-y-6', contentClassName)}>{children}</div>
    </div>
  );
};

export default FormSection;
