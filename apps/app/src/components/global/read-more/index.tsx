'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface ReadMoreProps {
  id: string;
  children: ReactNode;
  collapsedHeight?: number;
  fadeHeight?: number;
  moreLabel?: string;
  lessLabel?: string;
  className?: string;
  buttonClassName?: string;
}

const useOverflow = (
  ref: RefObject<HTMLElement | null>,
  maxHeight: number
): boolean => {
  const [overflow, setOverflow] = useState(false);

  useIsomorphicLayoutEffect(() => {
    if (!ref.current) {
      setOverflow(false);
      return;
    }
    const el = ref.current;
    const check = () => setOverflow(el.scrollHeight > maxHeight);
    check();
    const obs = new ResizeObserver(check);
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref, maxHeight]);

  return overflow;
};

export const ReadMore = ({
  id,
  children,
  collapsedHeight = 100,
  fadeHeight = 40,
  moreLabel = 'Show more',
  lessLabel = 'Show less',
  className,
  buttonClassName,
}: ReadMoreProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const canOverflow = useOverflow(containerRef, collapsedHeight);

  const toggle = useCallback(() => setIsExpanded((prev) => !prev), []);

  const style = useMemo<CSSProperties>(
    () => ({
      maxHeight: !isExpanded && canOverflow ? collapsedHeight : undefined,
      WebkitMaskImage:
        !isExpanded && canOverflow
          ? `linear-gradient(to bottom, black, black calc(100% - ${fadeHeight}px), transparent)`
          : undefined,
      maskImage:
        !isExpanded && canOverflow
          ? `linear-gradient(to bottom, black, black calc(100% - ${fadeHeight}px), transparent)`
          : undefined,
    }),
    [isExpanded, canOverflow, collapsedHeight, fadeHeight]
  );

  return (
    <div id={id} className={className}>
      <div
        ref={containerRef}
        style={style}
        className={cn(
          'relative overflow-hidden transition-all duration-300 ease-in-out',
          className
        )}
      >
        {children}
      </div>
      {canOverflow && (
        <Button
          variant="link"
          className={cn(
            'mt-2 inline-flex items-center gap-1 p-0 text-primary text-purple-400 hover:underline focus:outline-none focus:ring-0',
            buttonClassName
          )}
          onClick={toggle}
          aria-label={isExpanded ? lessLabel : moreLabel}
          aria-expanded={isExpanded}
          aria-controls={id}
        >
          {isExpanded ? (
            <>
              {lessLabel} <ChevronUp className="h-4 w-4" />
            </>
          ) : (
            <>
              {moreLabel} <ChevronDown className="h-4 w-4" />
            </>
          )}
        </Button>
      )}
    </div>
  );
};
