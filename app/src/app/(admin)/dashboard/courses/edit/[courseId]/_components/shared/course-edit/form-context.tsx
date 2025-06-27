import type { CourseFormData } from '@/hooks/course-form/schema';
import { createContext, useContext } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { CourseFormState, WizardStep } from './types';

export const WIZARD_STEPS: WizardStep[] = [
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
];

const CourseFormContext = createContext<CourseFormState | null>(null);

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
  steps = WIZARD_STEPS,
  isLoading = false,
  isSaving = false,
  hasUnsavedChanges = false,
  isFormLoaded = false,
  error = null,
  setIsLoading = () => {},
  setIsSaving = () => {},
  setHasUnsavedChanges = () => {},
  setError = () => {},
  validateCurrentStep = async () => true,
  navigateToStep = () => {},
}: {
  children: React.ReactNode;
  form: UseFormReturn<CourseFormData>;
  courseId: string;
  currentStep: string;
  steps?: WizardStep[];
  isLoading?: boolean;
  isSaving?: boolean;
  hasUnsavedChanges?: boolean;
  isFormLoaded?: boolean;
  error?: string | null;
  setIsLoading?: (loading: boolean) => void;
  setIsSaving?: (saving: boolean) => void;
  setHasUnsavedChanges?: (hasChanges: boolean) => void;
  setError?: (error: string | null) => void;
  validateCurrentStep?: () => Promise<boolean>;
  navigateToStep?: (stepKey: string) => void;
}) => {
  return (
    <CourseFormContext.Provider
      value={{
        form,
        courseId,
        currentStep,
        steps,
        isLoading,
        isSaving,
        hasUnsavedChanges,
        isFormLoaded,
        error,
        setIsLoading,
        setIsSaving,
        setHasUnsavedChanges,
        setError,
        validateCurrentStep,
        navigateToStep,
      }}
    >
      {children}
    </CourseFormContext.Provider>
  );
};
