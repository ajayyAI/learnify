'use client';

import { cn } from '@/lib/utils';
import {
  Check,
  CheckCircle,
  DollarSign,
  FileText,
  LayoutList,
  UploadCloud,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import React from 'react';
import { useCourseForm } from '../course-edit/form-context';

const iconMap = {
  FileText,
  DollarSign,
  LayoutList,
  UploadCloud,
  Users,
  CheckCircle,
};

const WizardProgressIndicator: React.FC = () => {
  const searchParams = useSearchParams();
  const currentStepParam = searchParams.get('step') || 'course-info';

  const { form, steps } = useCourseForm();

  const getCurrentStepNumber = () => {
    const step = steps.find((s) => s.key === currentStepParam);
    return step ? step.id : 1;
  };

  const currentStepNumber = getCurrentStepNumber();

  // Check if a step is valid based on form state
  const isStepValid = (stepKey: string) => {
    const { formState } = form;
    const formData = form.getValues();

    // Check both for absence of errors AND presence of required data
    switch (stepKey) {
      case 'course-info':
        return (
          !formState.errors.courseInfo &&
          formData.courseInfo.title &&
          formData.courseInfo.subtitle &&
          formData.courseInfo.description &&
          formData.courseInfo.category
        );
      case 'pricing-access':
        return (
          !formState.errors.pricing &&
          typeof formData.pricing.basePrice === 'number'
        );
      case 'curriculum-structure':
        return (
          !formState.errors.curriculum &&
          formData.curriculum.chapters.length > 0
        );
      case 'content-upload':
        return !formState.errors.content;
      case 'instructor-details':
        return (
          !formState.errors.instructor &&
          formData.instructor.primaryInstructor &&
          formData.instructor.instructorBio
        );
      case 'final-review':
        return !formState.errors.publish;
      default:
        return false;
    }
  };

  const getStepStatus = (stepKey: string) => {
    const stepIndex = steps.findIndex((s) => s.key === stepKey);
    const currentStepIndex = steps.findIndex((s) => s.key === currentStepParam);

    if (stepIndex < currentStepIndex && isStepValid(stepKey))
      return 'completed';
    if (stepKey === currentStepParam) return 'current';
    if (stepIndex <= currentStepIndex) return 'available';
    return 'pending';
  };

  const isStepClickable = (stepKey: string) => {
    const stepIndex = steps.findIndex((s) => s.key === stepKey);
    const currentStepIndex = steps.findIndex((s) => s.key === currentStepParam);
    return stepIndex <= currentStepIndex;
  };

  const getStepClasses = (
    status: 'completed' | 'current' | 'available' | 'pending'
  ) => {
    return cn(
      'flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-300',
      {
        'border-primary bg-primary text-primary-foreground':
          status === 'completed',
        'border-primary bg-background text-primary ring-2 ring-primary/20':
          status === 'current',
        'border-primary/50 bg-background text-primary/70 hover:border-primary hover:text-primary':
          status === 'available',
        'border-border bg-muted text-muted-foreground': status === 'pending',
      }
    );
  };

  const getLabelClasses = (
    status: 'completed' | 'current' | 'available' | 'pending'
  ) => {
    return cn('font-medium text-sm transition-colors', {
      'text-primary': status === 'current',
      'text-foreground': status === 'completed',
      'text-primary/70 hover:text-primary': status === 'available',
      'text-muted-foreground': status === 'pending',
    });
  };

  return (
    <div className="top-16 z-50 border-b bg-card">
      <div className="container mx-auto px-6 py-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-lg">Edit Course</h2>
            <p className="text-muted-foreground text-sm">
              {steps.find((s) => s.id === currentStepNumber)?.description}
            </p>
          </div>

          <div className="flex items-center space-x-4">
            <span className="text-muted-foreground text-sm">
              Step {currentStepNumber} of {steps.length}
            </span>
          </div>
        </div>

        <div className="hidden items-start md:flex">
          {steps.map((step, index) => {
            const status = getStepStatus(step.key);
            const IconComponent =
              iconMap[step.icon as keyof typeof iconMap] || FileText;
            const isClickable = isStepClickable(step.key);

            const stepContent = (
              <>
                <div className={getStepClasses(status)}>
                  {status === 'completed' ? (
                    <Check size={20} />
                  ) : (
                    <IconComponent size={20} />
                  )}
                </div>
                <div className="mt-2 w-32 text-center">
                  <p className={getLabelClasses(status)}>{step.label}</p>
                </div>
              </>
            );

            return (
              <React.Fragment key={step.id}>
                {isClickable ? (
                  <Link
                    href={step.path}
                    className="group flex cursor-pointer flex-col items-center transition-all duration-200 hover:scale-105"
                  >
                    {stepContent}
                  </Link>
                ) : (
                  <div className="group flex flex-col items-center transition-all duration-200">
                    {stepContent}
                  </div>
                )}

                {index < steps.length - 1 && (
                  <div
                    className={cn(
                      'mt-5 h-0.5 flex-1 transition-colors duration-300',
                      status === 'completed' ? 'bg-primary' : 'bg-border'
                    )}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>

        <div className="md:hidden">
          {/* Mobile view - simplified for now */}
          <div className="text-center">
            <p className="text-muted-foreground text-sm">
              Step {currentStepNumber} of {steps.length}:{' '}
              {steps.find((s) => s.id === currentStepNumber)?.label}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WizardProgressIndicator;
