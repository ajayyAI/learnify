import { cn } from '@learnify/design-system/lib/utils';
import type { ReactNode } from 'react';

type Props = {
  children?: ReactNode;
  className?: string;
  container?: string;
};

const BackdropGradient = ({ children, className, container }: Props) => (
  <div className={cn('relative flex w-full flex-col', container)}>
    <div
      className={cn(
        'radial--blur pointer-events-none absolute mx-10 rounded-full',
        className
      )}
    />
    {children}
  </div>
);

export default BackdropGradient;
