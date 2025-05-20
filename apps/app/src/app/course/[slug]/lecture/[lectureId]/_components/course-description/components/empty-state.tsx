'use client';

import { Card } from '@learnify/design-system/components/ui/card';
import { memo } from 'react';

/**
 * Empty state component for course description
 * Memoized to prevent unnecessary re-renders
 */
export const EmptyState = memo(function EmptyState() {
  return (
    <Card className="p-8 text-center">
      <p className="text-muted-foreground">No course information available.</p>
    </Card>
  );
});
