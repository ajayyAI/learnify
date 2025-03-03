import { Card } from '@learnify/design-system/components/ui/card';
import { cn } from '@learnify/design-system/lib/utils';
import type * as React from 'react';

type Props = {
  children: React.ReactNode;
  className?: string;
};

const GlassCard = ({ children, className }: Props) => {
  return (
    <Card
      className={cn(
        'rounded-2xl border border-gray-500/20 bg-gray/25 shadow-[0_20px_50px_rgba(0,_0,_0,_0.7)] backdrop-blur-xl',
        className
      )}
    >
      {children}
    </Card>
  );
};

export default GlassCard;
