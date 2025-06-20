'use client';

import { Button } from '@/components/ui/button';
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
import { ArrowLeft, ArrowRight, X, Save } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useState } from 'react';
import { useCourseFormStore } from '../../../store/course-form-store';

interface StepNavigationProps {
  onSave?: () => Promise<void>;
  onNext?: () => void;
  onPrevious?: () => void;
  isValid?: boolean;
  showSave?: boolean;
  showNext?: boolean;
  showPrevious?: boolean;
}

const StepNavigation: React.FC<StepNavigationProps> = ({
  onSave,
  onNext,
  onPrevious,
  isValid = true,
  showSave = true,
  showNext = true,
  showPrevious = true,
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showExitDialog, setShowExitDialog] = useState(false);
  
  const {
    steps,
    currentStep,
    setCurrentStep,
    isDirty,
    isSaving,
    saveDraft,
    setIsDirty,
  } = useCourseFormStore();

  const currentStepData = steps.find((s) => s.id === currentStep);
  const isLastStep = currentStep === steps.length;
  const isFirstStep = currentStep === 1;

  const handleNext = () => {
    if (onNext) {
      onNext();
      return;
    }

    if (currentStep < steps.length) {
      const nextStep = steps.find((s) => s.id === currentStep + 1);
      if (nextStep) {
        router.push(`?step=${nextStep.key}`);
        setCurrentStep(currentStep + 1);
      }
    }
  };

  const handlePrevious = () => {
    if (onPrevious) {
      onPrevious();
      return;
    }

    if (currentStep > 1) {
      const previousStep = steps.find((s) => s.id === currentStep - 1);
      if (previousStep) {
        router.push(`?step=${previousStep.key}`);
        setCurrentStep(currentStep - 1);
      }
    }
  };

  const handleSave = async () => {
    if (onSave) {
      await onSave();
    } else {
      await saveDraft();
    }
  };

  const handleExit = () => {
    if (isDirty) {
      setShowExitDialog(true);
    } else {
      router.push('/dashboard/courses');
    }
  };

  const confirmExit = () => {
    setIsDirty(false);
    router.push('/dashboard/courses');
  };

  return (
    <>
      <div className="sticky bottom-0 border-t bg-background/95 py-4 backdrop-blur-sm">
        <div className="container mx-auto flex items-center justify-between px-6">
          <div className="flex items-center space-x-4">
            {/* Exit Button */}
            <Button 
              type="button" 
              variant="ghost" 
              onClick={handleExit}
              className="text-muted-foreground hover:text-foreground"
            >
              <X size={16} className="mr-2" />
              Cancel
            </Button>

            {/* Save Draft Button */}
            {showSave && (
              <Button
                type="button"
                variant="outline"
                onClick={handleSave}
                disabled={isSaving}
                className="min-w-[120px]"
              >
                {isSaving ? (
                  <>
                    <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={16} className="mr-2" />
                    Save Draft
                  </>
                )}
              </Button>
            )}
          </div>

          <div className="flex items-center space-x-4">
            {/* Previous Button */}
            {showPrevious && !isFirstStep && (
              <Button
                type="button"
                variant="outline"
                onClick={handlePrevious}
                className="min-w-[120px]"
              >
                <ArrowLeft size={16} className="mr-2" />
                Previous
              </Button>
            )}

            {/* Next/Complete Button */}
            {showNext && (
              <Button
                type="button"
                onClick={handleNext}
                disabled={!isValid}
                className="min-w-[120px]"
              >
                {isLastStep ? (
                  <>
                    Complete
                    <ArrowRight size={16} className="ml-2" />
                  </>
                ) : (
                  <>
                    Next
                    <ArrowRight size={16} className="ml-2" />
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Exit Confirmation Dialog */}
      <AlertDialog open={showExitDialog} onOpenChange={setShowExitDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unsaved Changes</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes. Are you sure you want to leave? Your changes will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay and Save</AlertDialogCancel>
            <AlertDialogAction onClick={confirmExit} className="bg-destructive hover:bg-destructive/90">
              Leave without Saving
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default StepNavigation;
