'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import type * as React from 'react';

interface ReadMoreProps {
  id: string;
  children: ReactNode;
  amountOfWords?: number;
  maxHeight?: number;
}

const useOverflow = (ref: React.RefObject<HTMLElement>, maxHeight: number) => {
  const [overflow, setOverflow] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const element = ref.current;

    const checkOverflow = () => {
      setOverflow(element.scrollHeight > maxHeight);
    };

    checkOverflow();

    const observer = new ResizeObserver(() => {
      checkOverflow();
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, [ref, maxHeight]);

  return overflow;
};

export const ReadMore = ({
  id,
  children,
  amountOfWords = 36,
  maxHeight = 100,
}: ReadMoreProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const canOverflow = useOverflow(
    containerRef as React.RefObject<HTMLElement>,
    maxHeight
  );

  const handleToggle = () => setIsExpanded((prev) => !prev);
  const handleKeyboard = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      handleToggle();
    }
  };

  if (typeof children === 'string') {
    const words = children.split(' ');
    const shouldTruncate = words.length > amountOfWords;
    const beginText = shouldTruncate
      ? words.slice(0, amountOfWords - 1).join(' ')
      : children;
    const endText = words.slice(amountOfWords - 1).join(' ');

    return (
      <p id={id}>
        {beginText}
        {shouldTruncate && (
          <>
            {!isExpanded && <span>... </span>}
            <span
              className={isExpanded ? '' : 'hidden'}
              aria-hidden={!isExpanded}
            >
              {endText}
            </span>
            <Button
              className="p-0 text-purple-400 hover:no-underline"
              aria-expanded={isExpanded}
              aria-controls={id}
              variant="link"
              onClick={handleToggle}
              onKeyDown={handleKeyboard}
            >
              {isExpanded ? 'show less' : 'show more'}
            </Button>
          </>
        )}
      </p>
    );
  }

  return (
    <div id={id}>
      <div
        ref={containerRef}
        style={{
          maxHeight: isExpanded ? 'none' : maxHeight,
          overflow: 'hidden',
          transition: 'max-height 0.3s ease',
          position: 'relative',
        }}
      >
        {children}
        {!isExpanded && canOverflow && (
          <div
            className="pointer-events-none absolute right-0 bottom-0 left-0 h-24"
            style={{
              background:
                'linear-gradient(to top, hsl(var(--background) / 0.9), transparent)',
            }}
          />
        )}
      </div>
      {canOverflow && (
        <Button
          className="block p-0 text-purple-400 hover:no-underline"
          aria-expanded={isExpanded}
          aria-controls={id}
          variant="link"
          onClick={handleToggle}
          onKeyDown={handleKeyboard}
        >
          {isExpanded ? (
            <>
              show less <ChevronUp className="ml-1 inline-block h-4 w-4" />
            </>
          ) : (
            <>
              show more <ChevronDown className="ml-1 inline-block h-4 w-4" />
            </>
          )}
        </Button>
      )}
    </div>
  );
};
