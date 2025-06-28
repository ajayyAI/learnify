import type { CourseFormData } from '@/hooks/course-form/schema';
import type { ReactNode } from 'react';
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
  setError: (error: string | null) => void;
  validateCurrentStep: () => Promise<boolean>;
  navigateToStep: (stepKey: string) => void;
}

export interface ErrorFallbackProps {
  error: Error;
  onRetry: () => void;
}

export interface FormStepWrapperProps {
  children: ReactNode;
  onError: (error: Error) => void;
}

export interface CourseEditLayoutClientProps {
  courseId: string;
}
