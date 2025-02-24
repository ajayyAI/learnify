'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import type * as React from 'React';
import type { ButtonHTMLAttributes } from 'react';

interface GradientButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'sm' | 'lg' | 'default' | 'icon' | null | undefined;
  className?: string;
}

export const GradientButton: React.FC<GradientButtonProps> = ({
  children,
  size = 'sm',
  className = '',
  ...props
}) => {
  return (
    <Button
      size={size}
      className={cn(
        'w-full bg-gradient-to-r from-[#6e2fdc] to-[#af5bf7] font-bold text-white transition-all hover:from-[#6e2fdc]/95 hover:to-[#af5bf7]/95',
        className
      )}
      {...props}
    >
      {children}
    </Button>
  );
};
