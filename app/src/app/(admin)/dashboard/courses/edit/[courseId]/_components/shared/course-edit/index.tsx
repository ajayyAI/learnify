'use client';

import { Form } from '@/components/ui/form';
import { useAdminCourse } from '@/hooks/course-form';
import { useCourseForm } from '@/hooks/course-form';
import {
  type CourseFormData,
  courseFormSchema,
  getDefaultCourseFormValues,
  getStepSchema,
} from '@/hooks/course-form/schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import WizardProgressIndicator from '../progress-indicator';
import StepNavigation from '../step-navigation';

import { CourseUploadProvider } from '@/providers/course-upload-provider';
// Import step components
import ContentUploadStep from '../../steps/content-upload';
import CourseInfoStep from '../../steps/course-info';
import CurriculumStep from '../../steps/curriculum-structure';
import FinalReviewStep from '../../steps/final-review';
import { InstructorStep } from '../../steps/instructor-details';
import PricingAccessStep from '../../steps/pricing-access';
import { safeTransformCourseResponse } from '../../utils/course-transformation';
import { CourseEditErrorBoundary, FormStepWrapper } from './error-boundary';
import { CourseFormProvider } from './form-context';

export function CourseEditLayoutClient({
  courseId,
}: {
  courseId: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentStep = searchParams.get('step') || 'course-info';

  const { data: courseData, isLoading: isCourseLoading } =
    useAdminCourse(courseId);

  // Form setup
  const form = useForm<CourseFormData>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: getDefaultCourseFormValues(),
    mode: 'onChange',
  });

  // Simple save hook
  const saveHook = useCourseForm(courseId, form, safeTransformCourseResponse);

  // Local state
  const [isFormLoaded, setIsFormLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize form data when course data is loaded
  useEffect(() => {
    if (isFormLoaded || !courseData) return;

    const transformedData = safeTransformCourseResponse(courseData);
    if (transformedData) {
      form.reset(transformedData);
      saveHook.initializeBaseline(transformedData);
      setIsFormLoaded(true);
      setError(null);
    } else {
      setError('Failed to load course data');
    }
  }, [courseData, isFormLoaded, form, saveHook]);

  // Set up change detection when form is loaded
  useEffect(() => {
    if (!isFormLoaded) return;

    const unsubscribe = saveHook.setupChangeDetection();
    return unsubscribe;
  }, [isFormLoaded, saveHook]);

  // Prevent data loss on page refresh
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveHook.isDirty) {
        e.preventDefault();
        (e as unknown as { returnValue: string }).returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveHook.isDirty]);

  // Step validation
  const validateCurrentStep = useCallback(async (): Promise<boolean> => {
    const stepSchema = getStepSchema(currentStep);
    let formData = form.getValues();

    // Filter out incomplete resources for curriculum validation
    if (currentStep === 'curriculum-structure') {
      formData = {
        ...formData,
        curriculum: {
          ...formData.curriculum,
          chapters: formData.curriculum.chapters.map((chapter) => ({
            ...chapter,
            lessons: chapter.lessons.map((lesson) => ({
              ...lesson,
              resources: lesson.resources.filter((resource) => {
                // Only include complete resources for validation
                if (resource.type === 'INTERNAL') {
                  return Boolean(resource.assetId);
                }
                if (resource.type === 'EXTERNAL') {
                  return Boolean(resource.externalUrl?.trim());
                }
                return false;
              }),
            })),
          })),
        },
      };
    }

    try {
      await stepSchema.parseAsync(formData);
      return true;
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: Error logging for debugging
      console.error('Step validation failed:', error);
      return false;
    }
  }, [currentStep, form]);

  // Navigation
  const navigateToStep = useCallback(
    (stepKey: string) => {
      router.push(`?step=${stepKey}`);
    },
    [router]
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
        isSaving={saveHook.isSaving}
        isDirty={saveHook.isDirty}
        error={error}
        navigateToStep={navigateToStep}
        assetManager={saveHook.assetManager}
      >
        <CourseUploadProvider>
          <div className="flex min-h-screen flex-col bg-background">
            <WizardProgressIndicator />
            <main className="flex-grow">
              <Form {...form}>
                <form className="container mx-auto max-w-7xl px-6 py-8">
                  <FormStepWrapper
                    onError={(error: Error) => {
                      // biome-ignore lint/suspicious/noConsole: <explanation>
                      console.error('Form step render error:', error);
                      setError(`Form step error: ${error.message}`);
                    }}
                  >
                    <div className="mb-8">{renderCurrentStep()}</div>
                  </FormStepWrapper>
                </form>
              </Form>
            </main>

            <footer className="sticky bottom-0 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
              <StepNavigation
                isDirty={saveHook.isDirty}
                onSave={saveHook.save}
                onAutoSave={saveHook.autoSave}
                validateCurrentStep={validateCurrentStep}
              />
            </footer>
          </div>
        </CourseUploadProvider>
      </CourseFormProvider>
    </CourseEditErrorBoundary>
  );
}
