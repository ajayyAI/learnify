"use client"

import * as React from "react"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"

import { cn } from "@learnify/design-system/lib/utils"

// Memoize the Provider component to reduce re-renders
const TooltipProvider = React.memo(TooltipPrimitive.Provider)
TooltipProvider.displayName = 'TooltipProvider'

// Memoize the Root component to reduce re-renders
const Tooltip = React.memo(TooltipPrimitive.Root)
Tooltip.displayName = 'Tooltip'

// Memoize the Trigger component to reduce re-renders
const TooltipTrigger = React.memo(TooltipPrimitive.Trigger)
TooltipTrigger.displayName = 'TooltipTrigger'

// Memoize the content with a forwardRef for proper ref handling
const TooltipContent = React.memo(
  React.forwardRef<
    React.ElementRef<typeof TooltipPrimitive.Content>,
    React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
  >(({ className, sideOffset = 4, ...props }, ref) => {
    // Memoize the class name concatenation to prevent recalculation
    const contentClassName = React.useMemo(() => {
      return cn(
        "z-50 overflow-hidden rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
        className
      );
    }, [className]);

    return (
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          ref={ref}
          sideOffset={sideOffset}
          className={contentClassName}
          {...props}
        />
      </TooltipPrimitive.Portal>
    );
  })
)
TooltipContent.displayName = TooltipPrimitive.Content.displayName

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
