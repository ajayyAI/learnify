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

  if (!date) return <span>{fallback}</span>;

  try {
    const dateObj = new Date(date);

    if (!mounted) {
      // Return a placeholder that matches the server-rendered content
      return <span>{dateObj.toLocaleDateString()}</span>;
    }

    return <span>{formatDistanceToNow(dateObj, { addSuffix })}</span>;
  } catch {
    return <span>Invalid date</span>;
  }
}
