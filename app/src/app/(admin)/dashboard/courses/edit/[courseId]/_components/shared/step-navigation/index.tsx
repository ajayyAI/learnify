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
import { toast } from '@/hooks/use-toast';
import { ArrowLeft, ArrowRight, Save, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import type React from 'react';
import { useState } from 'react';
import type { CourseFormData } from '../../schema';
import { useCourseForm } from '../course-edit/form-context';

interface StepNavigationProps {
  hasUnsavedChanges: boolean;
  onSave: (data: CourseFormData) => Promise<void>;
  onPublish: (data: CourseFormData) => Promise<void>;
}

const StepNavigation: React.FC<StepNavigationProps> = ({
  hasUnsavedChanges,
  onSave,
  onPublish,
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showExitDialog, setShowExitDialog] = useState(false);

  const { form, steps, isSaving, currentStep } = useCourseForm();

  const currentStepData = steps.find((s) => s.key === currentStep);
  const currentStepNumber = currentStepData ? currentStepData.id : 1;

  const isLastStep = currentStepNumber === steps.length;
  const isFirstStep = currentStepNumber === 1;

  const handleNext = async () => {
    // Validate current step using form.trigger() to show field-level errors
    let isValid = false;

    switch (currentStep) {
      case 'course-info':
        isValid = await form.trigger([
          'courseInfo.title',
          'courseInfo.slug',
          'courseInfo.subtitle',
          'courseInfo.description',
          'courseInfo.level',
          'courseInfo.language',
          'courseInfo.category',
          'courseInfo.learningObjectives',
          'courseInfo.prerequisites',
        ]);
        break;
      case 'pricing-access':
        isValid = await form.trigger(['pricing']);
        break;
      case 'curriculum-structure':
        isValid = await form.trigger(['curriculum']);
        break;
      case 'content-upload':
        isValid = await form.trigger(['content']);
        break;
      case 'instructor-details':
        isValid = await form.trigger(['instructor']);
        break;
      case 'final-review':
        isValid = await form.trigger(['publish']);
        break;
      default:
        isValid = await form.trigger();
        break;
    }

    if (!isValid) {
      toast({
        title: 'Validation Error',
        description: 'Please complete all required fields before proceeding.',
        variant: 'destructive',
      });
      return;
    }

    if (currentStepNumber < steps.length) {
      const nextStep = steps.find((s) => s.id === currentStepNumber + 1);
      if (nextStep) {
        router.push(`?step=${nextStep.key}`);
      }
    }
  };

  const handlePrevious = () => {
    if (currentStepNumber > 1) {
      const previousStep = steps.find((s) => s.id === currentStepNumber - 1);
      if (previousStep) {
        router.push(`?step=${previousStep.key}`);
      }
    }
  };

  const handleSave = async () => {
    // For saving drafts, we don't need full validation - just save current state
    const data = form.getValues();
    await onSave(data);
  };

  const handlePublish = async () => {
    // For publishing, validate the entire form
    const isValid = await form.trigger();
    if (isValid) {
      const data = form.getValues();
      await onPublish(data);
    } else {
      toast({
        title: 'Validation Error',
        description: 'Please fix all errors before publishing.',
        variant: 'destructive',
      });
    }
  };

  const handleExit = () => {
    setShowExitDialog(true);
  };

  const confirmExit = () => {
    // Clear any persisted form data when user confirms exit
    if (typeof window !== 'undefined') {
      const courseId = window.location.pathname.match(/edit\/([^/?]+)/)?.[1];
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
              <X size={16} className="mr-2" />
              Cancel
            </Button>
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
          </div>

          <div className="flex items-center space-x-4">
            {!isFirstStep && (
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

            {isLastStep ? (
              <Button
                type="button"
                onClick={handlePublish}
                disabled={isSaving}
                className="min-w-[120px]"
              >
                {isSaving ? (
                  <>
                    <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                    Publishing...
                  </>
                ) : (
                  <>
                    Publish Course
                    <ArrowRight size={16} className="ml-2" />
                  </>
                )}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleNext}
                className="min-w-[120px]"
              >
                Next
                <ArrowRight size={16} className="ml-2" />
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
              {hasUnsavedChanges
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
              {hasUnsavedChanges ? 'Exit Without Saving' : 'Exit'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default StepNavigation;
