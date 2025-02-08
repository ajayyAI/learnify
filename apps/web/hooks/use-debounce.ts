import { useEffect, useRef, useState } from 'react';

export interface DebounceOptions {
  leading?: boolean;
  trailing?: boolean;
}

export function useDebounce<T>(
  value: T,
  delay: number,
  options: DebounceOptions = {}
): T {
  const { leading = false, trailing = true } = options;
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  const timeoutRef = useRef<NodeJS.Timeout>();
  const mountedRef = useRef(false);
  const pendingTrailingRef = useRef(false);

  // Track mounted state
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Main debounce effect
  useEffect(() => {
    if (!mountedRef.current) return;

    const shouldInvokeLeading = leading && !timeoutRef.current;

    // Clear any existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      pendingTrailingRef.current = false;
    }

    // Handle leading edge
    if (shouldInvokeLeading) {
      setDebouncedValue(value);
      pendingTrailingRef.current = true;
    }

    // Schedule trailing update
    timeoutRef.current = setTimeout(() => {
      if (!mountedRef.current) return;

      // Handle trailing edge
      if (trailing && (pendingTrailingRef.current || !shouldInvokeLeading)) {
        setDebouncedValue(value);
      }
      pendingTrailingRef.current = false;
      timeoutRef.current = undefined;
    }, delay);

    // Cleanup timeout
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = undefined;
      }
    };
  }, [value, delay, leading, trailing]);

  return debouncedValue;
}
