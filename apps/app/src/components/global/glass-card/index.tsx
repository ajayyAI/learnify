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
        className,
        'backdrop--blur__safari rounded-2xl border-themeGray bg-themeGray bg-opacity-40 bg-clip-padding backdrop-blur-4xl backdrop-filter'
      )}
    >
      {children}
    </Card>
  );
};

export default GlassCard;
