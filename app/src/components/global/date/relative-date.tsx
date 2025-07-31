'use client';

import { formatDistanceToNow } from 'date-fns';
import { useEffect, useState } from 'react';

interface RelativeDateProps {
  date: string | Date;
  addSuffix?: boolean;
}

/**
 * Client-only component to prevent hydration mismatches with relative dates
 */
export function RelativeDate({ date, addSuffix = true }: RelativeDateProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    // Return a placeholder that matches the server-rendered content
    const dateObj = new Date(date);
    return <div>{dateObj.toLocaleDateString()}</div>;
  }

  return <div>{formatDistanceToNow(new Date(date), { addSuffix })}</div>;
}
