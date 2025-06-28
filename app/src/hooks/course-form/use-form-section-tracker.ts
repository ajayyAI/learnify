import type { CourseFormData } from '@/hooks/course-form/schema';
import type { CourseSection } from '@/types';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useSectionChangeTracker } from './use-section-change-tracker';

/**
 * @interface FormSectionTrackerOptions
 * @description Options for configuring the form section tracker.
 *
 * @property {function} [onSectionChange] - Optional callback executed when a section's data changes.
 *   Receives the section key, its data, and the type of call ('immediate' or 'debounced').
 * @property {number} [debounceMs=1000] - The debounce delay in milliseconds for change detection.
 * @property {boolean} [disabled=false] - When true, disables all change tracking.
 */
interface FormSectionTrackerOptions {
  onSectionChange?: (
    section: CourseSection,
    data: CourseFormData[CourseSection],
    callType: 'immediate' | 'debounced'
  ) => void;
  debounceMs?: number;
  disabled?: boolean;
}

const SECTIONS_TO_TRACK: CourseSection[] = [
  'courseInfo',
  'pricing',
  'curriculum',
  'instructor',
  'publish',
];

/**
 * @function useFormSectionTracker
 * @description A hook to track unsaved changes across different sections of a form.
 * It uses a section-specific tracking approach to optimize performance and prevent
 * unnecessary re-renders of the entire form.
 *
 * This hook is the single source of truth for determining which sections of the form
 * have been modified from their baseline state.
 *
 * @param {UseFormReturn<CourseFormData>} form - The React Hook Form instance.
 * @param {FormSectionTrackerOptions} options - Configuration options for the tracker.
 *
 * @returns An object containing the tracker's state and methods:
 * - `changedSections`: An array of section keys that have unsaved changes.
 * - `hasChangedSections`: A boolean indicating if any section has unsaved changes.
 * - `getChangedSections`: A function that returns the array of changed section keys.
 * - `getSectionHasChanges`: A function to check if a specific section has changes.
 * - `updateBaseline`: A method to manually update the baseline for all sections.
 * - `markFormResetStart`: A method to signal the start of a global form reset.
 * - `markFormResetEnd`: A method to signal the end of a global form reset.
 * - `markSectionSaved`: A method to mark a specific section as saved, which updates its baseline.
 * - `clearAllChanges`: A method to clear all tracked changes and reset baselines.
 */
export function useFormSectionTracker(
  form: UseFormReturn<CourseFormData>,
  options: FormSectionTrackerOptions
) {
  const { onSectionChange, debounceMs = 1000, disabled } = options;

  // Track which sections have changes
  const [changedSections, setChangedSections] = useState<Set<CourseSection>>(
    new Set()
  );

  // Track if form is being reset globally
  const isGlobalResetActiveRef = useRef(false);

  // Section-specific change handler
  const handleSectionChange = useCallback(
    (
      section: CourseSection,
      data: CourseFormData[CourseSection],
      callType: 'immediate' | 'debounced'
    ) => {
      if (disabled || isGlobalResetActiveRef.current) return;

      // Update changed sections state
      setChangedSections((prev) => {
        if (prev.has(section)) return prev; // No change needed
        const newSet = new Set(prev);
        newSet.add(section);
        return newSet;
      });

      // Notify parent if callback is provided
      onSectionChange?.(section, data, callType);
    },
    [onSectionChange, disabled]
  );

  // Create section trackers
  const sectionTrackers = SECTIONS_TO_TRACK.map((section) => ({
    section,
    tracker: useSectionChangeTracker(form, section, {
      onSectionChange: handleSectionChange,
      debounceMs,
      disabled,
    }),
  }));

  // Initialize all section trackers
  useEffect(() => {
    const unsubscribers = sectionTrackers.map(({ tracker }) =>
      tracker.watchSection()
    );

    return () => {
      // Cleanup all watchers
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      // Cleanup timeouts
      sectionTrackers.forEach(({ tracker }) => tracker.cleanup());
    };
  }, [form, disabled, debounceMs]); // Only depend on form and options

  // Global form reset handling
  const markFormResetStart = useCallback(() => {
    isGlobalResetActiveRef.current = true;
    // Mark all section trackers as resetting
    sectionTrackers.forEach(({ tracker }) => tracker.markFormResetStart());
    // Clear changed sections
    setChangedSections(new Set());
  }, []);

  const markFormResetEnd = useCallback(() => {
    setTimeout(() => {
      isGlobalResetActiveRef.current = false;
      // Mark all section trackers as reset complete
      sectionTrackers.forEach(({ tracker }) => tracker.markFormResetEnd());
    }, 100);
  }, []);

  // Update baseline for all sections
  const updateBaseline = useCallback((newBaseline?: CourseFormData) => {
    if (newBaseline) {
      sectionTrackers.forEach(({ section, tracker }) => {
        tracker.updateBaseline(newBaseline[section]);
      });
    } else {
      sectionTrackers.forEach(({ tracker }) => {
        tracker.updateBaseline();
      });
    }
    setChangedSections(new Set());
  }, []);

  // Get sections that have changed
  const getChangedSections = useCallback((): CourseSection[] => {
    return Array.from(changedSections);
  }, [changedSections]);

  // Check if specific section has changes
  const getSectionHasChanges = useCallback(
    (section: CourseSection): boolean => {
      const tracker = sectionTrackers.find((t) => t.section === section);
      return tracker?.tracker.getSectionHasChanges() || false;
    },
    []
  );

  // Manual check for changes (for backward compatibility)
  const checkForChanges = useCallback(() => {
    const currentChanges = new Set<CourseSection>();

    sectionTrackers.forEach(({ section, tracker }) => {
      if (tracker.getSectionHasChanges()) {
        currentChanges.add(section);
        const currentData = form.getValues(section);
        handleSectionChange(section, currentData, 'immediate');
      }
    });

    setChangedSections(currentChanges);
  }, [form, handleSectionChange]);

  // Mark specific section as saved
  const markSectionSaved = useCallback((section: CourseSection) => {
    setChangedSections((prev) => {
      if (!prev.has(section)) return prev;
      const newSet = new Set(prev);
      newSet.delete(section);
      return newSet;
    });

    // Update baseline for this section
    const tracker = sectionTrackers.find((t) => t.section === section);
    if (tracker) {
      tracker.tracker.updateBaseline();
    }
  }, []);

  // Clear all changes
  const clearAllChanges = useCallback(() => {
    setChangedSections(new Set());
    sectionTrackers.forEach(({ tracker }) => tracker.updateBaseline());
  }, []);

  return {
    // State
    changedSections: Array.from(changedSections),
    hasChangedSections: changedSections.size > 0,

    // Methods
    checkForChanges,
    getChangedSections,
    getSectionHasChanges,
    updateBaseline,
    markFormResetStart,
    markFormResetEnd,
    markSectionSaved,
    clearAllChanges,
  };
}
