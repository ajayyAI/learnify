'use client';

import { formatDistanceToNow } from 'date-fns';
import { useEffect, useState } from 'react';

interface SafeRelativeDateProps {
  date: Date | string | null | undefined;
  addSuffix?: boolean;
  fallback?: string;
}

/**
 * Client-only component to prevent hydration mismatches with safe relative dates
 * Handles null/undefined values gracefully
 */
export function SafeRelativeDate({
  date,
  addSuffix = true,
  fallback = 'N/A',
}: SafeRelativeDateProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!date) return <div>{fallback}</div>;

  try {
    const dateObj = new Date(date);

    if (!mounted) {
      // Return a placeholder that matches the server-rendered content
      return <div>{dateObj.toLocaleDateString()}</div>;
    }

    return <div>{formatDistanceToNow(dateObj, { addSuffix })}</div>;
  } catch {
    return <div>Invalid date</div>;
  }
}
