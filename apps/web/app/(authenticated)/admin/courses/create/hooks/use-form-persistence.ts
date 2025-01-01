'use client';

import { useEffect, useState } from 'react';

export function useFormPersistence<T>(key: string, initialData: T) {
  const [data, setData] = useState<T>(() => {
    if (typeof window === 'undefined') return initialData;

    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialData;
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.warn('Error reading from localStorage:', error);
      return initialData;
    }
  });

  useEffect(() => {
    try {
      if (data !== initialData) {
        window.localStorage.setItem(key, JSON.stringify(data));
      }
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.warn('Error writing to localStorage:', error);
    }
  }, [key, data, initialData]);

  const clearPersistedData = () => {
    try {
      window.localStorage.removeItem(key);
      setData(initialData);
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.warn('Error clearing localStorage:', error);
    }
  };

  return [data, setData, clearPersistedData] as const;
}
