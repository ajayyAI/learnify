import type { CourseFormData } from '@/hooks/course-form/schema';
import type { UseFormReturn } from 'react-hook-form';

export interface WizardStep {
  id: number;
  key: string;
  label: string;
  description: string;
  path: string;
  icon: string;
}

export interface CourseFormState {
  form: UseFormReturn<CourseFormData>;
  courseId: string;
  currentStep: string;
  steps: WizardStep[];
  isLoading: boolean;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  isFormLoaded: boolean;
  error: string | null;
  setIsLoading: (loading: boolean) => void;
  setIsSaving: (saving: boolean) => void;
  setHasUnsavedChanges: (hasChanges: boolean) => void;
  setError: (error: string | null) => void;
  validateCurrentStep: () => Promise<boolean>;
  navigateToStep: (stepKey: string) => void;
}

export interface ErrorFallbackProps {
  error: Error;
  onRetry: () => void;
}

export interface FormStepWrapperProps {
  children: React.ReactNode;
  onError: (error: Error) => void;
}

export interface CourseEditLayoutClientProps {
  courseId: string;
}
