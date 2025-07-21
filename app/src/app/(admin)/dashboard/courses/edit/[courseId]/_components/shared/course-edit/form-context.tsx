import type { UseAssetManagerResult } from '@/hooks/course-form/core/asset-manager';
import type { CourseFormData } from '@/hooks/course-form/schema';
import { type ReactNode, createContext, useContext } from 'react';
import type { UseFormReturn } from 'react-hook-form';

// Wizard steps configuration
export const WIZARD_STEPS = [
  {
    id: 1,
    key: 'course-info',
    label: 'Course Info',
    description: 'Basic course information',
    path: '?step=course-info',
    icon: 'FileText',
  },
  {
    id: 2,
    key: 'pricing-access',
    label: 'Pricing',
    description: 'Set your course price',
    path: '?step=pricing-access',
    icon: 'DollarSign',
  },
  {
    id: 3,
    key: 'curriculum-structure',
    label: 'Curriculum',
    description: 'Structure your course',
    path: '?step=curriculum-structure',
    icon: 'LayoutList',
  },
  {
    id: 4,
    key: 'content-upload',
    label: 'Content',
    description: 'Upload course materials',
    path: '?step=content-upload',
    icon: 'UploadCloud',
  },
  {
    id: 5,
    key: 'instructor-details',
    label: 'Instructor',
    description: 'Instructor information',
    path: '?step=instructor-details',
    icon: 'Users',
  },
  {
    id: 6,
    key: 'final-review',
    label: 'Review',
    description: 'Final review and publish',
    path: '?step=final-review',
    icon: 'CheckCircle',
  },
] as const;

export type WizardStep = (typeof WIZARD_STEPS)[number];

interface SimpleCourseFormState {
  form: UseFormReturn<CourseFormData>;
  courseId: string;
  currentStep: string;
  steps: typeof WIZARD_STEPS;
  isSaving: boolean;
  isDirty: boolean;
  error: string | null;
  navigateToStep: (stepKey: string) => void;
  assetManager: UseAssetManagerResult;
}

const CourseFormContext = createContext<SimpleCourseFormState | null>(null);

export const useCourseForm = () => {
  const context = useContext(CourseFormContext);
  if (!context) {
    throw new Error('useCourseForm must be used within CourseFormProvider');
  }
  return context;
};

export const CourseFormProvider = ({
  children,
  form,
  courseId,
  currentStep,
  isSaving = false,
  isDirty = false,
  error = null,
  navigateToStep = () => {
    /* do nothing */
  },
  assetManager,
}: {
  children: ReactNode;
  form: UseFormReturn<CourseFormData>;
  courseId: string;
  currentStep: string;
  isSaving?: boolean;
  isDirty?: boolean;
  error?: string | null;
  navigateToStep?: (stepKey: string) => void;
  assetManager: UseAssetManagerResult;
}) => {
  return (
    <CourseFormContext.Provider
      value={{
        form,
        courseId,
        currentStep,
        steps: WIZARD_STEPS,
        isSaving,
        isDirty,
        error,
        navigateToStep,
        assetManager,
      }}
    >
      {children}
    </CourseFormContext.Provider>
  );
};
