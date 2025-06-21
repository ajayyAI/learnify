'use client';

import { Form } from '@/components/ui/form';
import { toast } from '@/hooks/use-toast';
import { CourseService } from '@/services/course-service';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  type CourseFormData,
  courseFormSchema,
  getDefaultCourseFormValues,
  getStepSchema,
} from '../../schema';
import WizardProgressIndicator from '../progress-indicator';
import StepNavigation from '../step-navigation';

// Import step components
import ContentUploadStep from '../../steps/content-upload';
import CourseInfoStep from '../../steps/course-info';
import CurriculumStep from '../../steps/curriculum-structure';
import FinalReviewStep from '../../steps/final-review';
import InstructorStep from '../../steps/instructor-details';
import PricingAccessStep from '../../steps/pricing-access';

import { FormStepWrapper } from './error-boundary';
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

  // Local state
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isFormLoaded, setIsFormLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form setup with persistence
  const getPersistedData = () => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem(`course-form-${courseId}`);
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (error) {
          console.error('Failed to parse saved form data:', error);
        }
      }
    }
    return getDefaultCourseFormValues();
  };

  const form = useForm<CourseFormData>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: getPersistedData(),
    mode: 'onChange',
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
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(
          `course-form-${courseId}`,
          JSON.stringify(value)
        );
      }

      // Mark as having unsaved changes only after initial load
      if (isFormLoaded) {
        setHasUnsavedChanges(true);
      }
    });
    return () => subscription.unsubscribe();
  }, [form, courseId, isFormLoaded]);

  // Initialize form data
  useEffect(() => {
    const loadCourseData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const data = await CourseService.getCourse(courseId);
        if (data) {
          form.reset(data);
          toast({
            title: 'Course Loaded',
            description: 'Course data has been loaded successfully.',
          });
        } else {
          toast({
            title: 'New Course',
            description: 'Starting with a new course template.',
          });
        }
      } catch (error) {
        const errorMessage =
          'Failed to load course data. Starting with a blank template.';
        console.error(errorMessage, error);
        setError(errorMessage);
        toast({
          title: 'Loading Error',
          description: errorMessage,
          variant: 'destructive',
        });
      } finally {
        setIsFormLoaded(true);
        setIsLoading(false);
      }
    };

    loadCourseData();
  }, [courseId, form]);

  // Handle browser navigation/refresh warning
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!hasUnsavedChanges) return;
      e.preventDefault();
      (e as unknown as { returnValue: string }).returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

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
    toast({
      title: 'Error',
      description: errorMessage,
      variant: 'destructive',
    });
  };

  // Handle form submission (save draft)
  const handleSave = async (data: CourseFormData) => {
    setIsSaving(true);
    setError(null);

    try {
      console.log('Saving course data:', data);

      const success = await CourseService.saveCourse(courseId, data);

      if (success) {
        toast({
          title: 'Success',
          description: 'Course saved as draft successfully.',
        });

        // Clear unsaved changes flag and persisted form data after successful save
        setHasUnsavedChanges(false);
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem(`course-form-${courseId}`);
        }
      } else {
        throw new Error('Save operation returned false');
      }
    } catch (error) {
      handleError(error, 'save course');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle course publishing
  const handlePublish = async (data: CourseFormData) => {
    setIsSaving(true);
    setError(null);

    try {
      console.log('Publishing course data:', data);

      const success = await CourseService.publishCourse(courseId, data);

      if (success) {
        toast({
          title: 'Success',
          description:
            "Course published successfully! It's now live for students.",
        });

        // Clear unsaved changes flag and persisted form data after successful publish
        setHasUnsavedChanges(false);
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem(`course-form-${courseId}`);
        }

        // Redirect to courses list
        router.push('/dashboard/courses');
      } else {
        throw new Error('Publish operation returned false');
      }
    } catch (error) {
      handleError(error, 'publish course');
    } finally {
      setIsSaving(false);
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

  // Loading state
  if (isLoading || !isFormLoaded) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto max-w-7xl px-6 py-8">
          <div className="flex min-h-[400px] items-center justify-center">
            <div className="text-center">
              <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              <h3 className="font-medium text-lg">Loading Course</h3>
              <p className="text-muted-foreground">
                Please wait while we load the course data...
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <CourseFormProvider
      form={form}
      courseId={courseId}
      currentStep={currentStep}
      steps={WIZARD_STEPS}
      isLoading={isLoading}
      isSaving={isSaving}
      hasUnsavedChanges={hasUnsavedChanges}
      isFormLoaded={isFormLoaded}
      error={error}
      setIsLoading={setIsLoading}
      setIsSaving={setIsSaving}
      setHasUnsavedChanges={setHasUnsavedChanges}
      setError={setError}
      validateCurrentStep={validateCurrentStep}
      navigateToStep={navigateToStep}
    >
      <div className="min-h-screen bg-background">
        <WizardProgressIndicator />

        <Form {...form}>
          <form className="container mx-auto max-w-7xl px-6 py-8">
            <FormStepWrapper
              onError={(error: Error) => handleError(error, 'render step')}
            >
              <div className="mb-8">{renderCurrentStep()}</div>
            </FormStepWrapper>
          </form>
        </Form>

        <div className="sticky bottom-0 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <StepNavigation
            hasUnsavedChanges={hasUnsavedChanges}
            onSave={handleSave}
            onPublish={handlePublish}
          />
        </div>
      </div>
    </CourseFormProvider>
  );
}
