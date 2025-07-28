import { useCallback } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { CourseFormData } from '../schema';
import { useAssetManager } from './asset-manager';
import { useStepSaver } from './step-saver';
import { useStepTracker } from './step-tracker';
import type { StepKey } from './types';

export interface CourseFormHookReturn {
  isSaving: boolean;
  saveStep: (stepKey: StepKey) => Promise<boolean>;
  isStepDirty: (stepKey: StepKey) => boolean;
  initializeForm: (courseData: CourseFormData) => void;
  refreshStepDirtyState: (stepKey: StepKey) => void;
  assetManager: ReturnType<typeof useAssetManager>;
  onFormReinitialize?: (courseData: CourseFormData) => void;
}

/**
 * Clean, modular course form hook
 * Combines step tracking, saving, and asset management
 */
export function useCourseForm(
  courseId: string,
  form: UseFormReturn<CourseFormData>,
  options?: {
    onFormReinitialize?: (courseData: CourseFormData) => void;
  }
): CourseFormHookReturn {
  // Core managers
  const assetManager = useAssetManager();
  const stepTracker = useStepTracker(form);
  const stepSaver = useStepSaver(courseId, assetManager, {
    onFormReinitialize: (courseData) => {
      form.reset(courseData);
      stepTracker.initializeAllBaselines(courseData);
      options?.onFormReinitialize?.(courseData);
    },
  });

  // Initialize form with course data
  const initializeForm = useCallback(
    (courseData: CourseFormData) => {
      form.reset(courseData);

      // Set baselines after form reset
      setTimeout(() => {
        stepTracker.initializeAllBaselines(courseData);
      }, 50);
    },
    [form, stepTracker]
  );

  // Save a specific step
  const saveStep = useCallback(
    async (stepKey: StepKey): Promise<boolean> => {
      const hasFormChanges = stepTracker.isStepDirty(stepKey);
      const hasPendingAssets = assetManager.state.pendingAssets.size > 0;
      const hasPendingDeletions = assetManager.state.deletedAssets.size > 0;

      // Nothing to save
      if (!hasFormChanges && !hasPendingAssets && !hasPendingDeletions) {
        return true;
      }

      try {
        const formData = form.getValues();
        const result = await stepSaver.saveStep({ stepKey, formData });

        if (result.success) {
          // Update baseline to reflect saved state
          stepTracker.updateBaseline(stepKey);
        }

        return result.success;
      } catch {
        return false;
      }
    },
    [stepTracker, assetManager.state, form, stepSaver]
  );

  // Refresh dirty state for a step
  const refreshStepDirtyState = useCallback(
    (stepKey: StepKey) => {
      const currentData = form.getValues();
      stepTracker.setBaseline(stepKey, currentData);
    },
    [form, stepTracker]
  );

  return {
    isSaving: stepSaver.isSaving,
    saveStep,
    isStepDirty: stepTracker.isStepDirty,
    initializeForm,
    refreshStepDirtyState,
    assetManager,
    onFormReinitialize: options?.onFormReinitialize,
  };
}
