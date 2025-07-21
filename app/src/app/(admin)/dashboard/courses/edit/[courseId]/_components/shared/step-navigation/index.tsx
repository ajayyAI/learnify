'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/sonner';
import { ArrowLeft, ArrowRight, Save, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type React from 'react';
import { useState } from 'react';
import { useCourseForm } from '../course-edit/form-context';

interface SaveResult {
  success: boolean;
  error?: string;
  savedSections?: string[];
}

interface StepNavigationProps {
  isDirty: boolean;
  onSave: () => Promise<SaveResult>;
  onAutoSave: () => Promise<boolean>;
  validateCurrentStep: () => Promise<boolean>;
}

// Regex constant for extracting courseId from the pathname
const COURSE_ID_REGEX = /edit\/([^/?]+)/;

const StepNavigation: React.FC<StepNavigationProps> = ({
  isDirty,
  onSave,
  onAutoSave,
  validateCurrentStep,
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: no
}) => {
  const router = useRouter();
  const [showExitDialog, setShowExitDialog] = useState(false);

  const { form, steps, isSaving, currentStep, assetManager } = useCourseForm();

  // Check if there are pending uploads or deletions
  const hasPendingUploads = assetManager.state.pendingAssets.size > 0;
  const hasPendingDeletions = assetManager.state.deletedAssets.size > 0;
  const hasPendingAssetChanges = hasPendingUploads || hasPendingDeletions;

  const currentStepData = steps.find((s) => s.key === currentStep);
  const currentStepNumber = currentStepData ? currentStepData.id : 1;

  const isLastStep = currentStepNumber === steps.length;
  const isFirstStep = currentStepNumber === 1;

  const handleNext = async () => {
    // Validate current step using form.trigger() to show field-level errors
    const isValid = await validateCurrentStep();

    if (!isValid) {
      toast.error('Please complete all required fields before proceeding.');
      return;
    }

    // Auto-save if there are unsaved changes or pending asset changes
    if (isDirty || hasPendingAssetChanges) {
      const saveSuccess = await onAutoSave();
      if (!saveSuccess) {
        toast.error('Failed to save changes. Please resolve and try again.');
        return;
      }
    }

    if (currentStepNumber < steps.length) {
      const nextStep = steps.find((s) => s.id === currentStepNumber + 1);
      if (nextStep) {
        router.push(`?step=${nextStep.key}`);
      }
    }
  };

  const handlePrevious = async () => {
    if (currentStepNumber > 1) {
      if (isDirty || hasPendingAssetChanges) {
        const saveSuccess = await onAutoSave();
        if (!saveSuccess) {
          toast.error('Failed to save changes. Please resolve and try again.');
          return;
        }
      }
      const previousStep = steps.find((s) => s.id === currentStepNumber - 1);
      if (previousStep) {
        router.push(`?step=${previousStep.key}`);
      }
    }
  };

  const handleSave = async () => {
    try {
      const result = await onSave();
      if (!result.success) {
        toast.error(result.error || 'Failed to save course. Please try again.');
      }
    } catch (_error) {
      toast.error('Failed to save course. Please try again.');
    }
  };

  const handlePublish = async () => {
    // For publishing, validate the entire form
    const isValid = await form.trigger();
    if (isValid) {
      // First save any changes or handle pending asset changes
      if (isDirty || hasPendingAssetChanges) {
        const saveResult = await onSave();
        if (!saveResult.success) {
          toast.error('Please save all changes before publishing.');
          return;
        }
      }

      // TODO: Implement publish functionality when needed
      toast.info('Publishing functionality will be implemented soon.');
    } else {
      toast.error('Please fix all errors before publishing.');
    }
  };

  const handleExit = () => {
    setShowExitDialog(true);
  };

  const confirmExit = () => {
    // Clear any persisted form data when user confirms exit
    if (typeof window !== 'undefined') {
      const courseId = window.location.pathname.match(COURSE_ID_REGEX)?.[1];
      if (courseId) {
        sessionStorage.removeItem(`course-form-${courseId}`);
      }
    }
    router.push('/dashboard/courses');
  };

  return (
    <>
      <div className="py-4">
        <div className="container mx-auto flex items-center justify-between px-6">
          <div className="flex items-center space-x-4">
            <Button
              type="button"
              variant="ghost"
              onClick={handleExit}
              className="text-muted-foreground hover:text-foreground"
            >
              <X size={16} />
              <span className="hidden sm:ml-2 sm:inline">Cancel</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleSave}
              disabled={isSaving || (!isDirty && !hasPendingAssetChanges)}
              className="sm:min-w-[120px]"
            >
              {isSaving ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  <span className="hidden sm:ml-2 sm:inline">
                    {assetManager.state.isProcessing
                      ? 'Processing...'
                      : 'Saving...'}
                  </span>
                </>
              ) : (
                <>
                  <Save size={16} />
                  <span className="hidden sm:ml-2 sm:inline">
                    {hasPendingAssetChanges ? 'Save Changes' : 'Save Draft'}
                  </span>
                </>
              )}
            </Button>
          </div>

          <div className="flex items-center space-x-4">
            {!isFirstStep && (
              <Button
                type="button"
                variant="outline"
                onClick={handlePrevious}
                disabled={isSaving}
                className="sm:min-w-[120px]"
              >
                <ArrowLeft size={16} />
                <span className="hidden sm:ml-2 sm:inline">Previous</span>
              </Button>
            )}

            {isLastStep ? (
              <Button
                type="button"
                onClick={handlePublish}
                disabled={isSaving}
                className="sm:min-w-[120px]"
              >
                {isSaving ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                    <span className="hidden sm:ml-2 sm:inline">
                      Publishing...
                    </span>
                  </>
                ) : (
                  <>
                    <span className="hidden sm:inline">Publish Course</span>
                    <ArrowRight size={16} className="sm:ml-2" />
                  </>
                )}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleNext}
                disabled={isSaving}
                className="sm:min-w-[120px]"
              >
                {isSaving ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                    <span className="hidden sm:ml-2 sm:inline">Saving...</span>
                  </>
                ) : (
                  <>
                    <span className="hidden sm:inline">Save & Continue</span>
                    <ArrowRight size={16} className="sm:ml-2" />
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>

      <AlertDialog open={showExitDialog} onOpenChange={setShowExitDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Exit Course Creation</AlertDialogTitle>
            <AlertDialogDescription>
              {isDirty
                ? 'You have unsaved changes. Are you sure you want to exit? All unsaved progress will be lost.'
                : 'Are you sure you want to exit course creation?'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continue Editing</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmExit}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isDirty ? 'Exit Without Saving' : 'Exit'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default StepNavigation;
