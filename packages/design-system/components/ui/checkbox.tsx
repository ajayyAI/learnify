"use client"

import * as React from "react"
import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import { cn } from "@learnify/design-system/lib/utils"
import { CheckIcon } from "@radix-ui/react-icons"

// Memoized indicator to prevent unnecessary re-renders
const MemoizedIndicator = React.memo(function CheckboxIndicator() {
  return (
    <CheckboxPrimitive.Indicator
      className="flex items-center justify-center text-current"
    >
      <CheckIcon className="h-4 w-4" />
    </CheckboxPrimitive.Indicator>
  );
});

// Optimized Checkbox component with memoization
const Checkbox = React.memo(
  React.forwardRef<
    React.ElementRef<typeof CheckboxPrimitive.Root>,
    React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
  >(({ className, ...props }, ref) => {
    // Memoize the class name concatenation to prevent recalculation
    const rootClassName = React.useMemo(() => {
      return cn(
        "peer h-4 w-4 shrink-0 rounded-sm border border-primary shadow focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
        className
      );
    }, [className]);

    return (
      <CheckboxPrimitive.Root
        ref={ref}
        className={rootClassName}
        {...props}
      >
        <MemoizedIndicator />
      </CheckboxPrimitive.Root>
    );
  })
);

Checkbox.displayName = CheckboxPrimitive.Root.displayName;

export { Checkbox }
