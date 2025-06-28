import type { CourseFormData } from '@/hooks/course-form/schema';
import type { CourseSection } from '@/types';
import { cloneDeep, isEqual } from 'lodash';
import { useCallback, useRef } from 'react';
import type { UseFormReturn } from 'react-hook-form';

interface SectionChangeTrackerOptions {
  onSectionChange: (
    section: CourseSection,
    data: CourseFormData[CourseSection],
    callType: 'immediate' | 'debounced'
  ) => void;
  debounceMs?: number;
  disabled?: boolean;
}

/**
 * Section-specific change tracker using state colocation principle.
 * This tracks changes only for a specific section, avoiding global re-renders.
 */
export function useSectionChangeTracker(
  form: UseFormReturn<CourseFormData>,
  section: CourseSection,
  options: SectionChangeTrackerOptions
) {
  const { onSectionChange, debounceMs = 1000, disabled } = options;

  // Track baseline for this specific section only
  const baselineRef = useRef<CourseFormData[CourseSection] | null>(null);

  // Debounce timeout for this section only
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Track if form is being reset
  const isFormResetActiveRef = useRef(false);

  // Initialize baseline for this section
  const initializeBaseline = useCallback(
    (data?: CourseFormData[CourseSection]) => {
      const sectionData = data || form.getValues(section);
      baselineRef.current = cloneDeep(sectionData);
    },
    [form, section]
  );

  // Check if this specific section has changed from baseline
  const hasChanged = useCallback(
    (currentData: CourseFormData[CourseSection]): boolean => {
      if (!baselineRef.current) return false;
      return !isEqual(currentData, baselineRef.current);
    },
    []
  );

  // Handle section change with debouncing
  const handleSectionChange = useCallback(
    (currentData: CourseFormData[CourseSection]) => {
      if (disabled || isFormResetActiveRef.current) return;

      // Clear existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Immediate callback
      if (hasChanged(currentData)) {
        onSectionChange(section, currentData, 'immediate');

        // Debounced callback
        timeoutRef.current = setTimeout(() => {
          // Get latest values to ensure consistency
          const latestData = form.getValues(section);
          if (hasChanged(latestData)) {
            onSectionChange(section, latestData, 'debounced');
          }
          timeoutRef.current = null;
        }, debounceMs);
      }
    },
    [section, disabled, hasChanged, onSectionChange, debounceMs, form]
  );

  // Create section-specific watcher
  const watchSection = useCallback(() => {
    const subscription = form.watch((values, { name }) => {
      if (disabled || isFormResetActiveRef.current) return;

      // Only proceed if the changed field belongs to this section
      // Field names come as "sectionName.fieldName" (e.g., "courseInfo.title")
      if (!name || !name.startsWith(`${section}.`)) return;

      const currentSectionData = values[
        section
      ] as CourseFormData[CourseSection];
      if (currentSectionData && hasChanged(currentSectionData)) {
        handleSectionChange(currentSectionData);
      }
    });

    return subscription.unsubscribe;
  }, [form, section, disabled, hasChanged, handleSectionChange]);

  // Mark form reset states
  const markFormResetStart = useCallback(() => {
    isFormResetActiveRef.current = true;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const markFormResetEnd = useCallback(() => {
    setTimeout(() => {
      isFormResetActiveRef.current = false;
      initializeBaseline();
    }, 100);
  }, [initializeBaseline]);

  // Update baseline for this section
  const updateBaseline = useCallback(
    (newData?: CourseFormData[CourseSection]) => {
      initializeBaseline(newData);
    },
    [initializeBaseline]
  );

  // Check if section has changes
  const getSectionHasChanges = useCallback((): boolean => {
    const currentData = form.getValues(section);
    return hasChanged(currentData);
  }, [form, section, hasChanged]);

  // Cleanup
  const cleanup = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  return {
    initializeBaseline,
    updateBaseline,
    markFormResetStart,
    markFormResetEnd,
    getSectionHasChanges,
    watchSection,
    cleanup,
  };
}
