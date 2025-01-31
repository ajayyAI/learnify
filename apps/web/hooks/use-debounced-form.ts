import { useCallback, useEffect, useRef, useState } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { useDebounce } from './use-debounce';

interface UseDebouncedFormOptions<T extends FieldValues> {
  form: UseFormReturn<T>;
  onUpdate: (changes: Partial<T>) => Promise<void>;
  delay?: number;
}

// biome-ignore lint/suspicious/noExplicitAny: <explanation>
export function useDebouncedForm<T extends Record<string, any>>({
  form,
  onUpdate,
  delay = 1000,
}: UseDebouncedFormOptions<T>) {
  const formStateRef = useRef<Partial<T>>({});
  const isMounted = useRef(true);
  const pendingUpdateRef = useRef<NodeJS.Timeout | null>(null);
  const isInitializedRef = useRef(false);
  const skipNextUpdateRef = useRef(false);
  const initTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [isPending, setIsPending] = useState(false);

  const watchedFields = form.watch();
  const debouncedFields = useDebounce(watchedFields, delay);

  const setFormState = useCallback((state: Partial<T>) => {
    formStateRef.current = state;

    // Clear any existing initialization timeout
    if (initTimeoutRef.current) {
      clearTimeout(initTimeoutRef.current);
    }

    // Set a timeout before allowing updates
    initTimeoutRef.current = setTimeout(() => {
      isInitializedRef.current = true;
    }, 1000); // 1 second grace period

    skipNextUpdateRef.current = true;
  }, []);

  useEffect(() => {
    isInitializedRef.current = false;
    isMounted.current = true;

    return () => {
      isMounted.current = false;
      if (pendingUpdateRef.current) {
        clearTimeout(pendingUpdateRef.current);
      }
      if (initTimeoutRef.current) {
        clearTimeout(initTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (
      !isMounted.current ||
      !isInitializedRef.current ||
      Object.keys(debouncedFields).length === 0
    ) {
      return;
    }

    if (skipNextUpdateRef.current) {
      skipNextUpdateRef.current = false;
      return;
    }

    if (pendingUpdateRef.current) {
      clearTimeout(pendingUpdateRef.current);
    }

    const changes = Object.entries(debouncedFields).reduce<Partial<T>>(
      (acc, [key, value]) => {
        const typedKey = key as keyof T;
        const prevValue = formStateRef.current[typedKey];

        if (
          value !== undefined &&
          JSON.stringify(prevValue) !== JSON.stringify(value)
        ) {
          acc[typedKey] = value;
        }
        return acc;
      },
      {}
    );

    if (Object.keys(changes).length === 0) {
      return;
    }

    setIsPending(true);

    pendingUpdateRef.current = setTimeout(async () => {
      if (isMounted.current) {
        try {
          await onUpdate(changes);
          formStateRef.current = { ...formStateRef.current, ...changes };
          setLastSavedAt(Date.now());
        } catch (error) {
          // biome-ignore lint/suspicious/noConsole: <explanation>
          console.error('Error updating form:', error);
        } finally {
          setIsPending(false);
        }
      }
    }, 0);

    return () => {
      if (pendingUpdateRef.current) {
        clearTimeout(pendingUpdateRef.current);
      }
    };
  }, [debouncedFields, onUpdate]);

  return {
    setFormState,
    lastSavedAt,
    isPending,
  };
}
