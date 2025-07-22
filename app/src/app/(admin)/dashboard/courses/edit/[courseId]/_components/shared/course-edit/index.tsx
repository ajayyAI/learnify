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

  // Simplified save hook with form reinitialization callback
  const courseForm = useCourseForm(courseId, form, {
    onFormReinitialize: (_) => {
      // This callback is triggered when the form is reinitialized with fresh data
      // after a successful save operation, ensuring lesson IDs are updated
    },
  });

  // Local state
  const [isFormLoaded, setIsFormLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize form data when course data is loaded
  useEffect(() => {
    if (isFormLoaded || !courseData) return;

    const transformedData = safeTransformCourseResponse(courseData);
    if (transformedData) {
      courseForm.initializeForm(transformedData);
      setIsFormLoaded(true);
      setError(null);
    } else {
      setError('Failed to load course data');
    }
  }, [courseData, isFormLoaded, courseForm]);

  // Get current step key for type safety
  const getCurrentStepKey = useCallback(() => {
    switch (currentStep) {
      case 'course-info':
        return 'course-info' as const;
      case 'pricing-access':
        return 'pricing-access' as const;
      case 'curriculum-structure':
        return 'curriculum-structure' as const;
      case 'content-upload':
        return 'content-upload' as const;
      case 'instructor-details':
        return 'instructor-details' as const;
      case 'final-review':
        return 'final-review' as const;
      default:
        return 'course-info' as const;
    }
  }, [currentStep]);

  // Check if current step has changes
  const isCurrentStepDirty = courseForm.isStepDirty(getCurrentStepKey());

  // Prevent data loss on page refresh
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const hasChanges =
        isCurrentStepDirty ||
        courseForm.assetManager.state.pendingAssets.size > 0;
      if (hasChanges) {
        e.preventDefault();
        (e as unknown as { returnValue: string }).returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isCurrentStepDirty, courseForm.assetManager.state.pendingAssets.size]);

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
    } catch (_error) {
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

  // Save current step
  const saveCurrentStep = useCallback(async () => {
    return await courseForm.saveStep(getCurrentStepKey());
  }, [courseForm, getCurrentStepKey]);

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
      onError={(error) => {
        setError(`Course editor error: ${error.message}`);
      }}
    >
      <CourseFormProvider
        form={form}
        courseId={courseId}
        currentStep={currentStep}
        isSaving={courseForm.isSaving}
        isDirty={isCurrentStepDirty}
        error={error}
        navigateToStep={navigateToStep}
        assetManager={courseForm.assetManager}
      >
        <CourseUploadProvider>
          <div className="flex min-h-screen flex-col bg-background">
            <WizardProgressIndicator />
            <main className="flex-grow">
              <Form {...form}>
                <form className="container mx-auto max-w-7xl px-6 py-8">
                  <FormStepWrapper
                    onError={(error: Error) => {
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
                isDirty={isCurrentStepDirty}
                onSave={saveCurrentStep}
                validateCurrentStep={validateCurrentStep}
              />
            </footer>
          </div>
        </CourseUploadProvider>
      </CourseFormProvider>
    </CourseEditErrorBoundary>
  );
}
