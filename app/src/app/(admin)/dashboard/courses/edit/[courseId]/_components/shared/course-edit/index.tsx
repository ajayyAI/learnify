'use client';

import { Form } from '@/components/ui/form';
import {
  type CourseFormData,
  courseFormSchema,
  getDefaultCourseFormValues,
  getStepSchema,
} from '@/hooks/course-form/schema';
import { useCourseSaveStrategy } from '@/hooks/course-form/use-course-save-strategy';
import { useFormChangeTracker } from '@/hooks/course-form/use-form-change-tracker';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import WizardProgressIndicator from '../progress-indicator';
import StepNavigation from '../step-navigation';

// Import step components
import ContentUploadStep from '../../steps/content-upload';
import CourseInfoStep from '../../steps/course-info';
import CurriculumStep from '../../steps/curriculum-structure';
import FinalReviewStep from '../../steps/final-review';
import InstructorStep from '../../steps/instructor-details';
import PricingAccessStep from '../../steps/pricing-access';

import { toast } from '@/components/ui/sonner';
import { useAdminCourse } from '@/hooks/course-form/use-admin-course';
import { safeTransformCourseResponse } from '../../utils/course-transformation';
import { CourseEditErrorBoundary, FormStepWrapper } from './error-boundary';
import { CourseFormProvider, WIZARD_STEPS } from './form-context';

// Main component
export function CourseEditLayoutClient({
  courseId,
}: {
  courseId: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentStep = searchParams.get('step') || 'course-info';

  const {
    data: courseData,
    isLoading: isCourseLoading,
    error: courseError,
    isError,
  } = useAdminCourse(courseId);

  // Local state
  const [isFormLoaded, setIsFormLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize form
  const form = useForm<CourseFormData>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: getDefaultCourseFormValues(),
    mode: 'onChange',
  });

  // Initialize save strategy
  const saveStrategy = useCourseSaveStrategy(courseId);

  // Track form changes (manual save only)
  const changeTracker = useFormChangeTracker(form, {
    onSectionChange: (section, _data, _callType) => {
      // Mark section as changed for manual save tracking
      saveStrategy.markSectionChanged(section);
    },
    disabled: false,
  });

  // Initialize form data when course data is loaded
  useEffect(() => {
    if (isFormLoaded) return; // Don't reinitialize

    if (courseData) {
      const transformedData = safeTransformCourseResponse(courseData);
      if (transformedData) {
        // Mark form reset start to prevent change detection
        changeTracker.markFormResetStart();

        form.reset(transformedData);
        setIsFormLoaded(true);
        setError(null);

        // Mark form reset end and update baseline
        changeTracker.markFormResetEnd();
      } else {
        setError('Failed to transform course data. Starting with defaults.');
        changeTracker.markFormResetStart();
        form.reset(getDefaultCourseFormValues());
        setIsFormLoaded(true);
        changeTracker.markFormResetEnd();
      }
    } else if (isError || courseError) {
      const errorMessage =
        courseError?.message ||
        'Failed to load course data. Starting with a blank template.';
      setError(errorMessage);
      changeTracker.markFormResetStart();
      form.reset(getDefaultCourseFormValues());
      setIsFormLoaded(true);
      changeTracker.markFormResetEnd();
    } else if (!isCourseLoading && !courseData) {
      // No data and no error - new course or data not ready
      changeTracker.markFormResetStart();
      form.reset(getDefaultCourseFormValues());
      setIsFormLoaded(true);
      changeTracker.markFormResetEnd();
    }
  }, [
    courseData,
    courseError,
    isError,
    isCourseLoading,
    form,
    isFormLoaded,
    changeTracker,
  ]);

  // Prevent data loss on page refresh
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveStrategy.hasChangedSections) {
        e.preventDefault();
        (e as unknown as { returnValue: string }).returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveStrategy.hasChangedSections]);

  // Step validation
  const validateCurrentStep = async (): Promise<boolean> => {
    const stepSchema = getStepSchema(currentStep);
    const formData = form.getValues();

    try {
      stepSchema.parse(formData);
      return true;
    } catch (error) {
      console.error('Step validation failed:', error);
      return false;
    }
  };

  // Navigation
  const navigateToStep = useCallback(
    (stepKey: string) => {
      router.push(`?step=${stepKey}`);
    },
    [router]
  );

  // Error handling
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  const handleError = useCallback((error: any, operation: string) => {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error(`Failed to ${operation}:`, error);

    let errorMessage = `Failed to ${operation}. Please try again.`;

    if (error?.message?.includes('network')) {
      errorMessage =
        'Network error. Please check your connection and try again.';
    } else if (error?.message?.includes('validation')) {
      errorMessage = 'Validation error. Please check all required fields.';
    } else if (error?.message?.includes('permission')) {
      errorMessage = "You don't have permission to perform this action.";
    }
    setError(errorMessage);
  }, []);

  // Manual save
  const handleSave = useCallback(
    async (data: CourseFormData) => {
      setError(null);

      try {
        const result = await saveStrategy.saveChangedSections(data);

        if (result.success) {
          if (result.savedSections && result.savedSections.length > 0) {
            toast.success('Course saved successfully!', {
              description: `Saved: ${result.savedSections.join(', ')}`,
              duration: 3000,
            });
          } else {
            toast.success('No changes to save', {
              description: 'All sections are up to date.',
              duration: 2000,
            });
          }
        }
      } catch (error) {
        handleError(error, 'save course');
      }
    },
    [saveStrategy, handleError]
  );

  // Publish
  const handlePublish = useCallback(
    async (data: CourseFormData) => {
      setError(null);

      try {
        await saveStrategy.saveAndPublish(data);
        toast.success('Course published successfully!');
      } catch (error) {
        handleError(error, 'publish course');
      }
    },
    [saveStrategy, handleError]
  );

  // Render current step
  const renderCurrentStep = () => {
    switch (currentStep) {
      case 'course-info':
        return <CourseInfoStep />;
      case 'pricing-access':
        return <PricingAccessStep />;
      case 'curriculum-structure':
        return <CurriculumStep />;
      case 'content-upload':
        return <ContentUploadStep />;
      case 'instructor-details':
        return <InstructorStep />;
      case 'final-review':
        return <FinalReviewStep />;
      default:
        return <CourseInfoStep />;
    }
  };

  // Loading state
  if (isCourseLoading || !isFormLoaded) {
    const loadingMessage = isCourseLoading
      ? 'Loading course data...'
      : 'Initializing form...';

    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto max-w-7xl px-6 py-8">
          <div className="flex min-h-[400px] items-center justify-center">
            <div className="text-center">
              <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              <h3 className="font-medium text-lg">Loading Course Editor</h3>
              <p className="text-muted-foreground">{loadingMessage}</p>
              {error && (
                <div className="mt-4 rounded-lg border border-yellow-200 bg-yellow-50 p-4">
                  <p className="text-sm text-yellow-800">{error}</p>
                  <p className="mt-1 text-xs text-yellow-600">
                    Editor will continue loading with default values
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <CourseEditErrorBoundary
      onError={(error, errorInfo) => {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Course edit form error:', error, errorInfo);
        setError(`Course editor error: ${error.message}`);
      }}
    >
      <CourseFormProvider
        form={form}
        courseId={courseId}
        currentStep={currentStep}
        steps={WIZARD_STEPS}
        isLoading={isCourseLoading}
        isSaving={saveStrategy.isSaving}
        hasUnsavedChanges={saveStrategy.hasChangedSections}
        isFormLoaded={isFormLoaded}
        error={error}
        setIsLoading={() => {}} // Managed by hooks
        setIsSaving={() => {}} // Managed by hooks
        setHasUnsavedChanges={() => {}} // Managed by hooks
        setError={setError}
        validateCurrentStep={validateCurrentStep}
        navigateToStep={navigateToStep}
      >
        <div className="flex min-h-screen flex-col bg-background">
          <WizardProgressIndicator />
          <main className="flex-grow">
            <Form {...form}>
              <form className="container mx-auto max-w-7xl px-6 py-8">
                <FormStepWrapper
                  onError={(error: Error) => {
                    console.error('Form step render error:', error);
                    setError(`Form step error: ${error.message}`);
                    toast.error('Error rendering form step');
                  }}
                >
                  <div className="mb-8">{renderCurrentStep()}</div>
                </FormStepWrapper>
              </form>
            </Form>
          </main>

          <footer className="sticky bottom-0 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <StepNavigation
              hasUnsavedChanges={saveStrategy.hasChangedSections}
              onSave={handleSave}
              onPublish={handlePublish}
            />
          </footer>
        </div>
      </CourseFormProvider>
    </CourseEditErrorBoundary>
  );
}
