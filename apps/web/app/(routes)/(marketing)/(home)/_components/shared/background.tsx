import { cn } from '@learnify/design-system/lib/utils';

interface BackgroundProps {
  className?: string;
  gradientPosition?: 'top' | 'bottom' | 'center';
  showGrid?: boolean;
  variant?: 'default' | 'bento' | 'glass';
}

export const Background = ({
  className,
  gradientPosition = 'center',
  showGrid = true,
  variant = 'default',
}: BackgroundProps) => {
  return (
    <>
      {/* Background Gradients */}
      <div className="absolute inset-0 z-0" aria-hidden="true">
        {variant === 'default' && (
          <div
            className={cn(
              'absolute h-[600px] w-[600px] rounded-[32px] bg-orange-500/10 blur-[160px] transition-all duration-1000',
              {
                '-left-4 top-0': gradientPosition === 'top',
                '-translate-x-1/2 -translate-y-1/2 top-1/2 left-1/2':
                  gradientPosition === 'center',
                '-right-4 bottom-0': gradientPosition === 'bottom',
              },
              className
            )}
          />
        )}

        {variant === 'bento' && (
          <>
            <div className="absolute top-1/4 left-1/4 h-64 w-64 rounded-3xl bg-orange-500/10 blur-[100px]" />
            <div className="absolute top-1/2 right-1/4 h-48 w-48 rounded-3xl bg-orange-600/10 blur-[80px]" />
            <div className="absolute bottom-1/4 left-1/3 h-56 w-56 rounded-3xl bg-orange-400/10 blur-[90px]" />
          </>
        )}

        {variant === 'glass' && (
          <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 via-transparent to-orange-600/5 backdrop-blur-3xl" />
        )}
      </div>

      {/* Grid Pattern */}
      {showGrid && (
        <div
          className={cn(
            'absolute inset-0 z-0 transition-opacity duration-500',
            {
              'opacity-[0.07]': variant === 'default',
              'opacity-[0.05]': variant === 'bento',
              'opacity-[0.03]': variant === 'glass',
            }
          )}
          aria-hidden="true"
        >
          <div
            className={cn('h-full w-full', {
              'bg-[linear-gradient(to_right,#333_1px,transparent_1px),linear-gradient(to_bottom,#333_1px,transparent_1px)] bg-[size:2rem_2rem]':
                variant === 'default',
              'bg-[linear-gradient(to_right,#333_1px,transparent_1px),linear-gradient(to_bottom,#333_1px,transparent_1px)] bg-[size:4rem_4rem]':
                variant === 'bento',
              'bg-[radial-gradient(#333_1px,transparent_1px)] bg-[size:2rem_2rem]':
                variant === 'glass',
            })}
          />
        </div>
      )}
    </>
  );
};
