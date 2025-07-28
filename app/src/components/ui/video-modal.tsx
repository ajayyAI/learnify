"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type AnimationStyle =
  | "from-bottom"
  | "from-center"
  | "from-top"
  | "from-left"
  | "from-right"
  | "fade"
  | "top-in-bottom-out"
  | "left-in-right-out";

interface VideoModalProps {
  animationStyle?: AnimationStyle;
  trigger: React.ReactNode;
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const animationVariants = {
  "from-bottom": {
    initial: { y: "100%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: "100%", opacity: 0 },
  },
  "from-center": {
    initial: { scale: 0.5, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    exit: { scale: 0.5, opacity: 0 },
  },
  "from-top": {
    initial: { y: "-100%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: "-100%", opacity: 0 },
  },
  "from-left": {
    initial: { x: "-100%", opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: "-100%", opacity: 0 },
  },
  "from-right": {
    initial: { x: "100%", opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: "100%", opacity: 0 },
  },
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  },
  "top-in-bottom-out": {
    initial: { y: "-100%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: "100%", opacity: 0 },
  },
  "left-in-right-out": {
    initial: { x: "-100%", opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: "100%", opacity: 0 },
  },
};

export function VideoModal({
  animationStyle = "from-center",
  trigger,
  title,
  description,
  children,
  className,
  open: controlledOpen,
  onOpenChange,
}: VideoModalProps) {
  const [internalOpen, setInternalOpen] = useState(false);

  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setIsOpen = onOpenChange || setInternalOpen;

  const selectedAnimation = animationVariants[animationStyle];

  const handleTriggerClick = () => {
    if (controlledOpen === undefined) {
      setInternalOpen(true);
    } else {
      onOpenChange?.(true);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  return (
    <>
      <div onClick={handleTriggerClick} className="cursor-pointer">
        {trigger}
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={handleClose}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-4 sm:p-6 md:p-8"
          >
            <motion.div
              {...selectedAnimation}
              transition={{
                type: "spring",
                damping: 25,
                stiffness: 400,
                mass: 0.8,
                duration: 0.3
              }}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "relative aspect-video w-full max-w-4xl",
                className
              )}
            >
              {/* Close Button */}
              <motion.button
                onClick={handleClose}
                className="absolute -top-12 right-0 sm:-top-14 md:-top-16 z-10 rounded-full bg-neutral-900/80 p-2 sm:p-2.5 md:p-3 text-white ring-1 ring-white/20 backdrop-blur-md hover:bg-neutral-900/90 transition-colors"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <X className="size-4 sm:size-5" />
              </motion.button>

              {/* Title and Description */}
              {(title || description) && (
                <div className="absolute -top-12 left-0 sm:-top-14 md:-top-16 text-white max-w-[calc(100%-3rem)] sm:max-w-[calc(100%-4rem)]">
                  {title && (
                    <h3 className="text-base sm:text-lg font-semibold mb-1 truncate">{title}</h3>
                  )}
                  {description && (
                    <p className="text-xs sm:text-sm text-white/80 truncate">{description}</p>
                  )}
                </div>
              )}

              {/* Video Container */}
              <div className="relative isolate z-[1] size-full overflow-hidden rounded-lg sm:rounded-xl md:rounded-2xl border border-white/10 sm:border-2 sm:border-white/20 shadow-2xl">
                {children}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}