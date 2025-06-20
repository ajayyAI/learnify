'use client';

import { cn } from '@/lib/utils';
import React from 'react';

interface FormSectionProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
}

const FormSection: React.FC<FormSectionProps> = ({
  title,
  description,
  icon,
  children,
  className,
  headerClassName,
  contentClassName,
}) => {
  return (
    <div className={cn('rounded-lg border bg-card p-6', className)}>
      <div className={cn('mb-6 flex items-center space-x-2', headerClassName)}>
        {icon && <div className="text-primary">{icon}</div>}
        <div>
          <h2 className="font-semibold text-xl">{title}</h2>
          {description && (
            <p className="text-muted-foreground text-sm">{description}</p>
          )}
        </div>
      </div>
      <div className={cn('space-y-6', contentClassName)}>
        {children}
      </div>
    </div>
  );
};

export default FormSection; 