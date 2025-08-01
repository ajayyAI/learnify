'use client';

import { format, formatDistanceToNow } from 'date-fns';
import { useEffect, useState } from 'react';

interface DualDateProps {
  date: string | Date;
  addSuffix?: boolean;
  absoluteFormat?: string;
}

/**
 * Client-only component to prevent hydration mismatches with dual date display
 * Shows both relative time and absolute date
 */
export function DualDate({
  date,
  addSuffix = true,
  absoluteFormat = 'PPP',
}: DualDateProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const dateObj = new Date(date);

  if (!mounted) {
    // Return a placeholder that matches the server-rendered content
    return (
      <div className="flex flex-col">
        <span>{dateObj.toLocaleDateString()}</span>
        <span className="text-muted-foreground text-xs">
          {format(dateObj, absoluteFormat)}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <span>{formatDistanceToNow(dateObj, { addSuffix })}</span>
      <span className="text-muted-foreground text-xs">
        {format(dateObj, absoluteFormat)}
      </span>
    </div>
  );
}
