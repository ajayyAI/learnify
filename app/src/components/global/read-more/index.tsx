'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';

interface ReadMoreProps {
  id: string;
  children: ReactNode;
  collapsedHeight?: number;
  moreLabel?: string;
  lessLabel?: string;
  className?: string;
  buttonClassName?: string;
}

/**
 * ReadMore component that starts collapsed by default
 * Uses CSS-only approach to avoid layout shifts and improve performance
 * Only shows button if content actually overflows
 */
export const ReadMore = ({
  id,
  children,
  collapsedHeight = 300,
  moreLabel = 'Show more',
  lessLabel = 'Show less',
  className,
  buttonClassName,
}: ReadMoreProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showButton, setShowButton] = useState(true); // Start with true to avoid flash
  const contentRef = useRef<HTMLDivElement>(null);

  // Check if content overflows after first render
  useEffect(() => {
    if (contentRef.current) {
      const isOverflowing = contentRef.current.scrollHeight > collapsedHeight;
      setShowButton(isOverflowing);
    }
  }, [collapsedHeight]);

  const toggle = () => setIsExpanded(!isExpanded);

  return (
    <div id={id} className={className}>
      <div
        ref={contentRef}
        className={cn(
          'relative overflow-hidden transition-all duration-300 ease-in-out',
          !isExpanded &&
            showButton &&
            'after:pointer-events-none after:absolute after:right-0 after:bottom-0 after:left-0 after:h-12 after:bg-gradient-to-t after:from-background after:to-transparent'
        )}
        style={{
          maxHeight:
            isExpanded || !showButton ? 'none' : `${collapsedHeight}px`,
        }}
      >
        {children}
      </div>

      {/* Only show button if content overflows */}
      {showButton && (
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
