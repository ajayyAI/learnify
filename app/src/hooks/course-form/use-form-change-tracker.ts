import type { CourseFormData } from '@/app/(admin)/dashboard/courses/edit/[courseId]/_components/schema';
import type { CourseSection, FormChangeTrackerOptions } from '@/types';
import { isEqual } from 'lodash';
import { useCallback, useEffect, useRef } from 'react';
import type { UseFormReturn } from 'react-hook-form';

export function useFormChangeTracker(
  form: UseFormReturn<CourseFormData>,
  options: FormChangeTrackerOptions
) {
  const { onSectionChange, debounceMs = 1000 } = options;
  const previousValuesRef = useRef<CourseFormData | null>(null);
  const timeoutsRef = useRef<Record<CourseSection, NodeJS.Timeout>>(
    {} as Record<CourseSection, NodeJS.Timeout>
  );
  const isInitialLoadRef = useRef(true);

  // Debounced change handler with better error handling
  const handleSectionChange = useCallback(
    (section: CourseSection, current: CourseFormData[CourseSection]) => {
      // Clear any existing timeout for this section
      if (timeoutsRef.current[section]) {
        clearTimeout(timeoutsRef.current[section]);
      }

      // Set new timeout to notify about the change
      timeoutsRef.current[section] = setTimeout(() => {
        try {
          onSectionChange(section, current);
        } catch (error) {
          console.error(`Error handling section change for ${section}:`, error);
        } finally {
          delete timeoutsRef.current[section];
        }
      }, debounceMs);
    },
    [onSectionChange, debounceMs]
  );

  useEffect(() => {
    const subscription = form.watch((values, { name, type }) => {
      if (!values || !previousValuesRef.current) {
        // Store initial values and skip first change detection
        if (values) {
          previousValuesRef.current = JSON.parse(
            JSON.stringify(values)
          ) as CourseFormData;
        }
        return;
      }

      // Skip if this is the initial load
      if (isInitialLoadRef.current) {
        isInitialLoadRef.current = false;
        return;
      }

      const currentValues = values as CourseFormData;
      const previousValues = previousValuesRef.current;

      // If we have a specific field change, be more targeted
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
          const current = currentValues[section];
          const previous = previousValues[section];

          // Skip if no real change
          if (!isEqual(current, previous)) {
            handleSectionChange(section, current);
          }
        }
        return; // Exit early for targeted changes
      } else {
        // Fallback to checking all sections
        const sectionsToCheck: Array<{
          section: CourseSection;
          current: CourseFormData[CourseSection];
          previous: CourseFormData[CourseSection] | undefined;
        }> = [
          {
            section: 'courseInfo',
            current: currentValues.courseInfo,
            previous: previousValues.courseInfo,
          },
          {
            section: 'pricing',
            current: currentValues.pricing,
            previous: previousValues.pricing,
          },
          {
            section: 'curriculum',
            current: currentValues.curriculum,
            previous: previousValues.curriculum,
          },
          {
            section: 'instructor',
            current: currentValues.instructor,
            previous: previousValues.instructor,
          },
          {
            section: 'publish',
            current: currentValues.publish,
            previous: previousValues.publish,
          },
        ];

        sectionsToCheck.forEach(({ section, current, previous }) => {
          if (!isEqual(current, previous)) {
            handleSectionChange(section, current);
          }
        });
      }

      // Update the previous values reference
      previousValuesRef.current = JSON.parse(
        JSON.stringify(currentValues)
      ) as CourseFormData;
    });

    return () => {
      subscription.unsubscribe();
      // Clear all timeouts on cleanup
      Object.values(timeoutsRef.current).forEach((timeout) => {
        clearTimeout(timeout);
      });
    };
  }, [form, handleSectionChange]);

  // Initialize with current values
  useEffect(() => {
    const currentValues = form.getValues();
    if (currentValues && !previousValuesRef.current) {
      previousValuesRef.current = JSON.parse(
        JSON.stringify(currentValues)
      ) as CourseFormData;
    }
  }, [form]);

  // Force immediate check for changes (useful for manual triggers)
  const checkForChanges = useCallback(() => {
    const currentValues = form.getValues();
    if (!previousValuesRef.current || !currentValues) return;

    const sectionsToCheck: Array<{
      section: CourseSection;
      current: CourseFormData[CourseSection];
      previous: CourseFormData[CourseSection] | undefined;
    }> = [
      {
        section: 'courseInfo',
        current: currentValues.courseInfo,
        previous: previousValuesRef.current.courseInfo,
      },
      {
        section: 'pricing',
        current: currentValues.pricing,
        previous: previousValuesRef.current.pricing,
      },
      {
        section: 'curriculum',
        current: currentValues.curriculum,
        previous: previousValuesRef.current.curriculum,
      },
      {
        section: 'instructor',
        current: currentValues.instructor,
        previous: previousValuesRef.current.instructor,
      },
      {
        section: 'publish',
        current: currentValues.publish,
        previous: previousValuesRef.current.publish,
      },
    ];

    sectionsToCheck.forEach(({ section, current, previous }) => {
      if (!isEqual(current, previous)) {
        onSectionChange(section, current);
      }
    });

    previousValuesRef.current = JSON.parse(
      JSON.stringify(currentValues)
    ) as CourseFormData;
  }, [form, onSectionChange]);

  // Get list of changed sections since last check
  const getChangedSections = useCallback(() => {
    const currentValues = form.getValues();
    if (!previousValuesRef.current || !currentValues) return [];

    const changes: CourseSection[] = [];
    const sectionsToCheck: Array<{
      section: CourseSection;
      current: CourseFormData[CourseSection];
      previous: CourseFormData[CourseSection] | undefined;
    }> = [
      {
        section: 'courseInfo',
        current: currentValues.courseInfo,
        previous: previousValuesRef.current.courseInfo,
      },
      {
        section: 'pricing',
        current: currentValues.pricing,
        previous: previousValuesRef.current.pricing,
      },
      {
        section: 'curriculum',
        current: currentValues.curriculum,
        previous: previousValuesRef.current.curriculum,
      },
      {
        section: 'instructor',
        current: currentValues.instructor,
        previous: previousValuesRef.current.instructor,
      },
      {
        section: 'publish',
        current: currentValues.publish,
        previous: previousValuesRef.current.publish,
      },
    ];

    sectionsToCheck.forEach(({ section, current, previous }) => {
      if (!isEqual(current, previous)) {
        changes.push(section);
      }
    });

    return changes;
  }, [form]);

  return {
    checkForChanges,
    getChangedSections,
  };
}
