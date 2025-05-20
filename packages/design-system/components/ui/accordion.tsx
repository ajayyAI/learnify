"use client"

import React from "react";
import * as AccordionPrimitive from "@radix-ui/react-accordion"
import { cn } from "@learnify/design-system/lib/utils"
import { ChevronDownIcon } from "@radix-ui/react-icons"

// Memoized ChevronDown icon to prevent unnecessary re-renders
const MemoizedChevronIcon = React.memo(function MemoizedChevronIcon() {
  return (
    <ChevronDownIcon 
      className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200" 
    />
  );
});

// Memoize the Accordion Root component
const Accordion = React.memo(AccordionPrimitive.Root);
Accordion.displayName = 'Accordion';

// Memoize the AccordionItem with optimized rendering
const AccordionItem = React.memo(
  React.forwardRef<
    React.ElementRef<typeof AccordionPrimitive.Item>,
    React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Item>
  >(({ className, ...props }, ref) => {
    // Memoize the class name concatenation
    const itemClassName = React.useMemo(() => {
      return cn("border-b", className);
    }, [className]);

    return (
      <AccordionPrimitive.Item
        ref={ref}
        className={itemClassName}
        {...props}
      />
    );
  })
);
AccordionItem.displayName = "AccordionItem";

// Memoize the AccordionTrigger with optimized rendering
const AccordionTrigger = React.memo(
  React.forwardRef<
    React.ElementRef<typeof AccordionPrimitive.Trigger>,
    React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Trigger>
  >(({ className, children, ...props }, ref) => {
    // Memoize the class name concatenation
    const triggerClassName = React.useMemo(() => {
      return cn(
        "flex flex-1 items-center justify-between py-4 text-sm font-medium transition-all hover:underline text-left [&[data-state=open]>svg]:rotate-180",
        className
      );
    }, [className]);

    return (
      <AccordionPrimitive.Header className="flex">
        <AccordionPrimitive.Trigger
          ref={ref}
          className={triggerClassName}
          {...props}
        >
          {children}
          <MemoizedChevronIcon />
        </AccordionPrimitive.Trigger>
      </AccordionPrimitive.Header>
    );
  })
);
AccordionTrigger.displayName = AccordionPrimitive.Trigger.displayName;

// Memoize the AccordionContent with optimized rendering
const AccordionContent = React.memo(
  React.forwardRef<
    React.ElementRef<typeof AccordionPrimitive.Content>,
    React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Content>
  >(({ className, children, ...props }, ref) => {
    // Memoize the content class name
    const contentClassName = React.useMemo(() => {
      return cn("pb-4 pt-0", className);
    }, [className]);

    return (
      <AccordionPrimitive.Content
        ref={ref}
        className="overflow-hidden text-sm data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
        {...props}
      >
        <div className={contentClassName}>{children}</div>
      </AccordionPrimitive.Content>
    );
  })
);
AccordionContent.displayName = AccordionPrimitive.Content.displayName;

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
