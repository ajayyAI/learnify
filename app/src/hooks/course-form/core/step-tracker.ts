import { isEqual } from 'lodash';
import { useCallback, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { CourseFormData } from '../schema';
import { extractStepData } from './step-data-extractor';
import type { StepKey } from './types';

/**
 * Simple step-based change tracking
 * Maintains baselines for each step and detects changes
 */
export function useStepTracker(form: UseFormReturn<CourseFormData>) {
  const [baselines, setBaselines] = useState<Record<StepKey, unknown>>(
    {} as Record<StepKey, unknown>
  );

  const setBaseline = useCallback(
    (stepKey: StepKey, formData: CourseFormData) => {
      const cleanData = extractStepData(stepKey, formData);
      setBaselines((prev) => ({
        ...prev,
        [stepKey]: cleanData,
      }));
    },
    []
  );

  const isStepDirty = useCallback(
    (stepKey: StepKey): boolean => {
      const baseline = baselines[stepKey];
      if (!baseline) return false;

      const currentData = form.getValues();
      const cleanCurrentData = extractStepData(stepKey, currentData);

      return !isEqual(cleanCurrentData, baseline);
    },
    [baselines, form]
  );

  const updateBaseline = useCallback(
    (stepKey: StepKey) => {
      const currentData = form.getValues();
      setBaseline(stepKey, currentData);
    },
    [form, setBaseline]
  );

  const initializeAllBaselines = useCallback(
    (formData: CourseFormData) => {
      const steps: StepKey[] = [
        'course-info',
        'pricing-access',
        'curriculum-structure',
        'content-upload',
        'instructor-details',
        'final-review',
      ];

      steps.forEach((step) => {
        setBaseline(step, formData);
      });
    },
    [setBaseline]
  );

  return {
    setBaseline,
    isStepDirty,
    updateBaseline,
    initializeAllBaselines,
  };
}
