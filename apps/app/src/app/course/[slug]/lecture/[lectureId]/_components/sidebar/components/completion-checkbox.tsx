'use client';

import { Checkbox } from '@learnify/design-system/components/ui/checkbox';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import { cn } from '@learnify/design-system/lib/utils';
import type { MouseEvent } from 'react';
import { memo, useCallback, useMemo } from 'react';

interface CompletionCheckboxProps {
  isCompleted?: boolean;
  isEnrolled?: boolean;
  onToggle?: () => void;
}

// Static class names that don't depend on props
const STATIC_CHECKBOX_CLASSES = cn(
  'cursor-pointer',
  'data-[state=checked]:bg-primary',
  'data-[state=checked]:border-primary',
  'data-[state=checked]:hover:bg-primary/80',
  'focus-visible:ring-2',
  'focus-visible:ring-primary',
  'h-4',
  'w-4'
);

// Memoized tooltip trigger component with optimized props
const MemoizedTooltipTrigger = memo(
  function MemoizedTooltipTrigger({
    isCompleted,
    isEnrolled,
    tooltipContent,
    checkboxClassNames,
    handleToggle,
    handleClick,
  }: {
    isCompleted: boolean;
    isEnrolled: boolean;
    tooltipContent: string;
    checkboxClassNames: string;
    handleToggle: () => void;
    handleClick: (e: MouseEvent) => void;
  }) {
    return (
      <TooltipTrigger asChild>
        <span>
          <Checkbox
            checked={isCompleted}
            onCheckedChange={handleToggle}
            onClick={handleClick}
            className={checkboxClassNames}
            disabled={!isEnrolled}
            aria-label={tooltipContent}
          />
        </span>
      </TooltipTrigger>
    );
  },
  (prev, next) =>
    prev.isCompleted === next.isCompleted &&
    prev.isEnrolled === next.isEnrolled &&
    prev.tooltipContent === next.tooltipContent &&
    prev.checkboxClassNames === next.checkboxClassNames &&
    prev.handleToggle === next.handleToggle &&
    prev.handleClick === next.handleClick
);

// Custom equality function for CompletionCheckbox
const checkboxPropsAreEqual = (
  prev: CompletionCheckboxProps,
  next: CompletionCheckboxProps
) => {
  return (
    prev.isCompleted === next.isCompleted &&
    prev.isEnrolled === next.isEnrolled &&
    prev.onToggle === next.onToggle
  );
};

/**
 * Optimized component for lesson completion checkbox
 */
export const CompletionCheckbox = memo(function CompletionCheckbox({
  isCompleted = false,
  isEnrolled = false,
  onToggle,
}: CompletionCheckboxProps) {
  // Create stable callbacks
  const handleToggle = useCallback(() => {
    isEnrolled && onToggle?.();
  }, [isEnrolled, onToggle]);

  const handleClick = useCallback((e: MouseEvent) => {
    e.stopPropagation();
  }, []);

  // Memoize derived values
  const { tooltipContent, checkboxClassNames } = useMemo(
    () => ({
      tooltipContent: isEnrolled
        ? isCompleted
          ? 'Mark as incomplete'
          : 'Mark as complete'
        : 'Enroll to track progress',
      checkboxClassNames: cn(
        STATIC_CHECKBOX_CLASSES,
        !isEnrolled && 'cursor-not-allowed opacity-50'
      ),
    }),
    [isEnrolled, isCompleted]
  );

  return (
    <Tooltip>
      <MemoizedTooltipTrigger
        isCompleted={isCompleted}
        isEnrolled={isEnrolled}
        tooltipContent={tooltipContent}
        checkboxClassNames={checkboxClassNames}
        handleToggle={handleToggle}
        handleClick={handleClick}
      />
      <TooltipContent side="right" className="text-xs">
        {tooltipContent}
      </TooltipContent>
    </Tooltip>
  );
}, checkboxPropsAreEqual);
