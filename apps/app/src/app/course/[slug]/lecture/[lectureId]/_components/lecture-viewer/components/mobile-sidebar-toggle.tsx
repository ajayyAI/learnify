'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import { ChevronLeft } from 'lucide-react';
import { memo } from 'react';

interface MobileSidebarToggleProps {
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
}

/**
 * Mobile sidebar toggle button component
 * Renders a button for toggling sidebar visibility on mobile devices
 */
export const MobileSidebarToggle = memo(function MobileSidebarToggle({
  isSidebarOpen,
  toggleSidebar,
}: MobileSidebarToggleProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleSidebar}
      className="-translate-y-1/2 fixed top-1/2 right-0 z-50 h-10 w-8 rounded-l-full bg-primary hover:bg-primary/90 lg:hidden"
      aria-label={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
    >
      <ChevronLeft
        className={cn(
          'h-6 w-6 text-primary-foreground transition-transform',
          isSidebarOpen && 'rotate-180'
        )}
      />
    </Button>
  );
});
