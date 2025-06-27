import type { CourseFormData } from '@/hooks/course-form/schema';
import type { CourseSection, FormChangeTrackerOptions } from '@/types';
import { isEqual } from 'lodash';
import { useCallback, useEffect, useRef } from 'react';
import type { UseFormReturn } from 'react-hook-form';

export function useFormChangeTracker(
  form: UseFormReturn<CourseFormData>,
  options: FormChangeTrackerOptions & {
    courseStatus?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
    disabled?: boolean;
  }
) {
  const { onSectionChange, debounceMs = 1000, disabled } = options;

  // Track the baseline values (after initial load/reset)
  const baselineValuesRef = useRef<CourseFormData | null>(null);

  // Track when form is being programmatically updated
  const isFormResetActiveRef = useRef(false);

  // Debounce timeouts
  const timeoutsRef = useRef<Record<CourseSection, NodeJS.Timeout>>(
    {} as Record<CourseSection, NodeJS.Timeout>
  );

  // Debounced change handler
  const handleSectionChange = useCallback(
    (section: CourseSection, current: CourseFormData[CourseSection]) => {
      if (disabled || isFormResetActiveRef.current) {
        return;
      }

      // Clear any existing timeout for this section
      if (timeoutsRef.current[section]) {
        clearTimeout(timeoutsRef.current[section]);
      }

      // Set new timeout for debounced callback
      timeoutsRef.current[section] = setTimeout(() => {
        try {
          const latestValues = form.getValues();
          const latestSectionData = latestValues[section];
          onSectionChange(section, latestSectionData, 'debounced');
        } catch (error) {
          console.error(`Error handling section change for ${section}:`, error);
        } finally {
          delete timeoutsRef.current[section];
        }
      }, debounceMs);
    },
    [onSectionChange, debounceMs, disabled, form]
  );

  // Check if a section has actually changed from baseline
  const hasUserChangesInSection = useCallback(
    (
      section: CourseSection,
      currentData: CourseFormData[CourseSection]
    ): boolean => {
      if (!baselineValuesRef.current) return false;

      const baselineData = baselineValuesRef.current[section];
      return !isEqual(currentData, baselineData);
    },
    []
  );

  // Main form watcher
  useEffect(() => {
    const subscription = form.watch((values, { name, type }) => {
      // Skip if disabled, no values, or during form reset
      if (disabled || !values || isFormResetActiveRef.current) {
        return;
      }

      const currentValues = values as CourseFormData;

      // Initialize baseline if not set
      if (!baselineValuesRef.current) {
        baselineValuesRef.current = JSON.parse(
          JSON.stringify(currentValues)
        ) as CourseFormData;
        return;
      }

      // Handle specific field changes (user interactions)
      if (name && type === 'change') {
        const section = name.split('.')[0] as CourseSection;

        if (
          [
            'courseInfo',
            'pricing',
            'curriculum',
            'instructor',
            'publish',
          ].includes(section)
        ) {
          const currentSectionData = currentValues[section];

          // Only notify if this is a real user change from baseline
          if (hasUserChangesInSection(section, currentSectionData)) {
            try {
              onSectionChange(section, currentSectionData, 'immediate');
              handleSectionChange(section, currentSectionData);
            } catch (error) {
              console.error(
                `Error in change notification for ${section}:`,
                error
              );
            }
          }
        }
      }
    });

    return () => {
      subscription.unsubscribe();
      Object.values(timeoutsRef.current).forEach(clearTimeout);
    };
  }, [
    form,
    handleSectionChange,
    onSectionChange,
    hasUserChangesInSection,
    disabled,
  ]);

  // Cleanup timeouts
  useEffect(() => {
    return () => {
      Object.values(timeoutsRef.current).forEach(clearTimeout);
    };
  }, []);

  // Public API for managing baseline
  const updateBaseline = useCallback(
    (newBaseline?: CourseFormData) => {
      const values = newBaseline || form.getValues();
      baselineValuesRef.current = JSON.parse(
        JSON.stringify(values)
      ) as CourseFormData;
    },
    [form]
  );

  const markFormResetStart = useCallback(() => {
    isFormResetActiveRef.current = true;
  }, []);

  const markFormResetEnd = useCallback(() => {
    // Small delay to ensure form.reset() effects are complete
    setTimeout(() => {
      isFormResetActiveRef.current = false;
      updateBaseline();
    }, 100);
  }, [updateBaseline]);

  // Get sections that have changed from baseline
  const getChangedSections = useCallback((): CourseSection[] => {
    if (!baselineValuesRef.current) return [];

    const currentValues = form.getValues();
    const changes: CourseSection[] = [];

    const sectionsToCheck: CourseSection[] = [
      'courseInfo',
      'pricing',
      'curriculum',
      'instructor',
      'publish',
    ];

    sectionsToCheck.forEach((section) => {
      if (hasUserChangesInSection(section, currentValues[section])) {
        changes.push(section);
      }
    });

    return changes;
  }, [form, hasUserChangesInSection]);

  // Force check for changes
  const checkForChanges = useCallback(() => {
    if (!baselineValuesRef.current) return;

    const currentValues = form.getValues();
    const sectionsToCheck: CourseSection[] = [
      'courseInfo',
      'pricing',
      'curriculum',
      'instructor',
      'publish',
    ];

    sectionsToCheck.forEach((section) => {
      if (hasUserChangesInSection(section, currentValues[section])) {
        onSectionChange(section, currentValues[section], 'immediate');
      }
    });
  }, [form, hasUserChangesInSection, onSectionChange]);

  return {
    checkForChanges,
    getChangedSections,
    updateBaseline,
    markFormResetStart,
    markFormResetEnd,
  };
}
