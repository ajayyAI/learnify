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

  // Form persistence utilities
  const storageKey = `course-form-${courseId}`;

  const getPersistedData = useCallback((): CourseFormData | null => {
    try {
      // Check if we're in the browser environment
      if (typeof window === 'undefined') return null;

      const stored = sessionStorage.getItem(storageKey);
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.warn('Failed to load persisted form data:', error);
      return null;
    }
  }, [storageKey]);

  const saveFormData = useCallback(
    (data: CourseFormData) => {
      try {
        // Check if we're in the browser environment
        if (typeof window === 'undefined') return;

        sessionStorage.setItem(storageKey, JSON.stringify(data));
      } catch (error) {
        console.warn('Failed to persist form data:', error);
      }
    },
    [storageKey]
  );

  const _clearFormData = useCallback(() => {
    try {
      // Check if we're in the browser environment
      if (typeof window === 'undefined') return;

      sessionStorage.removeItem(storageKey);
    } catch (error) {
      console.warn('Failed to clear form data:', error);
    }
  }, [storageKey]);

  // Local state
  const [isFormLoaded, setIsFormLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form setup with persistence
  const getInitialData = (): CourseFormData => {
    const persistedData = getPersistedData();
    if (persistedData) {
      return persistedData;
    }

    // Transform course data if available
    if (courseData) {
      const transformedData = safeTransformCourseResponse(courseData);
      if (transformedData) {
        return transformedData;
      }
    }

    return getDefaultCourseFormValues();
  };

  const form = useForm<CourseFormData>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: getInitialData(),
    mode: 'onChange',
  });

  // Initialize save strategy AFTER form is created and with proper initial data
  const saveStrategy = useCourseSaveStrategy(
    courseId,
    getDefaultCourseFormValues()
  );

  // Track form changes and notify save strategy
  useFormChangeTracker(form, {
    onSectionChange: (section, data) => {
      saveStrategy.markSectionChanged(section);

      // Auto-save section if enabled
      if (section !== 'publish') {
        // Don't auto-save publish section
        saveStrategy.autoSaveSection(section, data);
      }
    },
    debounceMs: 500,
  });

  // Validation helper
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

  // Navigation helper
  const navigateToStep = (stepKey: string) => {
    router.push(`?step=${stepKey}`);
  };

  // Save form data to sessionStorage on changes
  useEffect(() => {
    const subscription = form.watch((value) => {
      saveFormData(value as CourseFormData);

      // This is handled by the change tracker now
    });
    return () => subscription.unsubscribe();
  }, [form, courseId, isFormLoaded, saveFormData]);

  // Initialize form data when course data is loaded
  useEffect(() => {
    // Don't initialize multiple times
    if (isFormLoaded) return;

    if (courseData) {
      const transformedData = safeTransformCourseResponse(courseData);
      if (transformedData) {
        form.reset(transformedData);
        setIsFormLoaded(true);
        // Clear any previous errors
        setError(null);
      } else {
        const errorMessage =
          'Failed to transform course data. Starting with defaults.';
        setError(errorMessage);
        form.reset(getDefaultCourseFormValues());
        setIsFormLoaded(true);
      }
    } else if (isError || courseError) {
      // Handle errors but still allow form to be used
      const errorMessage =
        courseError?.message ||
        'Failed to load course data. Starting with a blank template.';
      setError(errorMessage);
      form.reset(getDefaultCourseFormValues());
      setIsFormLoaded(true);
    } else if (!isCourseLoading && !courseData) {
      // No data and no error - likely a new course or data not ready yet
      form.reset(getDefaultCourseFormValues());
      setIsFormLoaded(true);
    }
  }, [courseData, courseError, isError, isCourseLoading, form, isFormLoaded]);

  // Handle browser navigation/refresh warning
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!saveStrategy.hasChangedSections) return;
      e.preventDefault();
      (e as unknown as { returnValue: string }).returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveStrategy.hasChangedSections]);

  // Enhanced error handler
  const handleError = (error: any, operation: string) => {
    console.error(`Failed to ${operation}:`, error);

    let errorMessage = `Failed to ${operation}. Please try again.`;

    // Handle specific error types
    if (error?.message?.includes('network')) {
      errorMessage =
        'Network error. Please check your connection and try again.';
    } else if (error?.message?.includes('validation')) {
      errorMessage = 'Validation error. Please check all required fields.';
    } else if (error?.message?.includes('permission')) {
      errorMessage = "You don't have permission to perform this action.";
    }

    setError(errorMessage);
    toast.error(errorMessage);
  };

  // Handle form submission (save draft)
  const handleSave = async (data: CourseFormData) => {
    setError(null);

    try {
      const result = await saveStrategy.saveAllChanges(data);

      // Show success message
      toast.success('Course saved successfully!', {
        description: 'All your changes have been saved.',
        duration: 3000,
      });
    } catch (error) {
      handleError(error, 'save course');
    }
  };

  // Handle course publishing
  const handlePublish = async (data: CourseFormData) => {
    setError(null);

    try {
      const result = await saveStrategy.saveAndPublish(data);
      toast.success('Course published successfully!');
    } catch (error) {
      handleError(error, 'publish course');
    }
  };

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

  // Loading state with better error handling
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
        setIsLoading={() => {}} // Not used since managed by hook
        setIsSaving={() => {}} // Not used since managed by hook
        setHasUnsavedChanges={() => {
          // This is managed by the save strategy now
        }}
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
                  onError={(error: Error) => handleError(error, 'render step')}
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
