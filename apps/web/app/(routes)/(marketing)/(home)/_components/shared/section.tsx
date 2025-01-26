import { cn } from '@learnify/design-system/lib/utils';
import type { ReactNode } from 'react';
import { Background } from './background';

type SectionProperties = {
  readonly children: ReactNode;
  readonly variant?: 'default' | 'bento' | 'glass';
  readonly bentoLayout?: boolean;
  readonly gradientPosition?: 'top' | 'bottom';
  readonly className?: string;
};

export const Section = ({
  children,
  variant = 'default',
  bentoLayout,
  gradientPosition,
  className,
}: SectionProperties) => {
  return (
    <section
      className={cn(
        'relative w-full py-16 sm:py-24 md:py-32',
        bentoLayout && 'overflow-hidden',
        className
      )}
    >
      <Background variant={variant} gradientPosition={gradientPosition} />
      <div className="relative z-10 w-full">{children}</div>
    </section>
  );
};
