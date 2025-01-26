'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  options: {
    serializer?: (value: T) => string;
    deserializer?: (value: string) => T;
    validation?: (value: unknown) => value is T;
  } = {}
) {
  // Store options in ref to avoid dependency issues
  const optionsRef = useRef({
    serializer: options.serializer || JSON.stringify,
    deserializer: options.deserializer || JSON.parse,
    validation:
      options.validation ||
      (((value: unknown) => value !== undefined) as (
        value: unknown
      ) => value is T),
  });

  // Update ref when options change
  useEffect(() => {
    optionsRef.current = {
      serializer: options.serializer || JSON.stringify,
      deserializer: options.deserializer || JSON.parse,
      validation:
        options.validation ||
        (((value: unknown) => value !== undefined) as (
          value: unknown
        ) => value is T),
    };
  }, [options.serializer, options.deserializer, options.validation]);

  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      if (typeof window === 'undefined') return initialValue;

      const item = window.localStorage.getItem(key);
      if (!item) return initialValue;

      const parsed = optionsRef.current.deserializer(item);
      return optionsRef.current.validation(parsed) ? parsed : initialValue;
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.warn(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  const setValue = useCallback(
    (value: T | ((val: T) => T)) => {
      try {
        const valueToStore =
          value instanceof Function ? value(storedValue) : value;

        // Use ref to get latest serializer
        const shouldUpdate =
          optionsRef.current.serializer(valueToStore) !==
          optionsRef.current.serializer(storedValue);

        if (!shouldUpdate) return;

        setStoredValue(valueToStore);

        if (typeof window !== 'undefined') {
          window.localStorage.setItem(
            key,
            optionsRef.current.serializer(valueToStore)
          );
        }
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.warn(`Error writing to localStorage key "${key}":`, error);
      }
    },
    [key, storedValue] // Only primitive dependencies
  );

  // Sync between tabs and windows
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key !== key) return;

      try {
        const newValue = event.newValue
          ? optionsRef.current.deserializer(event.newValue)
          : initialValue;

        if (
          optionsRef.current.validation(newValue) &&
          newValue !== storedValue
        ) {
          setStoredValue(newValue);
        }
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.warn(`Error syncing localStorage key "${key}":`, error);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [key, initialValue, storedValue]); // Simplified dependencies

  // Handle key changes
  useEffect(() => {
    try {
      const item = window.localStorage.getItem(key);
      const currentValue = item
        ? optionsRef.current.deserializer(item)
        : initialValue;

      if (
        optionsRef.current.validation(currentValue) &&
        currentValue !== storedValue
      ) {
        setStoredValue(currentValue);
      }
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.warn(`Error updating localStorage key "${key}":`, error);
    }
  }, [key, initialValue, storedValue]); // Proper dependencies

  return [storedValue, setValue] as const;
}
