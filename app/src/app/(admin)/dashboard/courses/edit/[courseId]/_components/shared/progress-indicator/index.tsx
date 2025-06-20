'use client';

import { cn } from '@/lib/utils';
import {
  Check,
  DollarSign,
  FileText,
  LayoutList,
  UploadCloud,
  Users,
  CheckCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import React from 'react';
import { useCourseFormStore } from '../../../store/course-form-store';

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
  
  const { 
    steps, 
    currentStep, 
    setCurrentStep,
    isSaving,
    lastSaved
  } = useCourseFormStore();

  const getCurrentStepNumber = () => {
    const step = steps.find((s) => s.key === currentStepParam);
    return step ? step.id : 1;
  };

  const currentStepNumber = getCurrentStepNumber();
  const currentStepData = steps.find((s) => s.id === currentStepNumber);

  React.useEffect(() => {
    if (currentStepNumber !== currentStep) {
      setCurrentStep(currentStepNumber);
    }
  }, [currentStepNumber, currentStep, setCurrentStep]);

  const getStepStatus = (stepNumber: number) => {
    const step = steps.find((s) => s.id === stepNumber);
    if (!step) return 'pending';
    
    if (step.isCompleted) return 'completed';
    if (stepNumber === currentStepNumber) return 'current';
    if (stepNumber < currentStepNumber) return 'available';
    return 'pending';
  };

  const isStepClickable = (stepNumber: number) => {
    const step = steps.find((s) => s.id === stepNumber);
    return step && (step.isCompleted || stepNumber <= currentStepNumber);
  };

  const getStepClasses = (status: 'completed' | 'current' | 'available' | 'pending') => {
    return cn(
      'flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-300',
      {
        'border-primary bg-primary text-primary-foreground': status === 'completed',
        'border-primary bg-background text-primary ring-2 ring-primary/20': status === 'current',
        'border-primary/50 bg-background text-primary/70 hover:border-primary hover:text-primary': status === 'available',
        'border-border bg-muted text-muted-foreground': status === 'pending',
      }
    );
  };

  const getLabelClasses = (status: 'completed' | 'current' | 'available' | 'pending') => {
    return cn('font-medium text-sm transition-colors', {
      'text-primary': status === 'current',
      'text-foreground': status === 'completed',
      'text-primary/70 hover:text-primary': status === 'available',
      'text-muted-foreground': status === 'pending',
    });
  };

  return (
    <div className="sticky top-16 z-50 border-b bg-card">
      <div className="container mx-auto px-6 py-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-lg">Create Course</h2>
            {currentStepData && (
              <p className="text-muted-foreground text-sm">
                {currentStepData.description}
              </p>
            )}
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Save Status */}
            {isSaving && (
              <div className="flex items-center space-x-2 text-muted-foreground text-sm">
                <div className="h-2 w-2 animate-pulse rounded-full bg-primary"></div>
                <span>Saving...</span>
              </div>
            )}
            
            {lastSaved && !isSaving && (
              <div className="text-muted-foreground text-sm">
                Saved {new Date(lastSaved).toLocaleTimeString()}
              </div>
            )}
            
            {/* Step Counter */}
            <span className="text-muted-foreground text-sm">
              Step {currentStepNumber} of {steps.length}
            </span>
          </div>
        </div>

        {/* Desktop: Full step-by-step indicator */}
        <div className="hidden items-start md:flex">
          {steps.map((step, index) => {
            const status = getStepStatus(step.id);
            const IconComponent = iconMap[step.icon as keyof typeof iconMap] || FileText;
            const isClickable = isStepClickable(step.id);

            return (
              <React.Fragment key={step.id}>
                {isClickable ? (
                  <Link
                    href={step.path}
                    className={cn(
                      "group flex flex-col items-center transition-all duration-200 hover:scale-105 cursor-pointer"
                    )}
                  >
                    <div className={getStepClasses(status)}>
                      {status === 'completed' ? (
                        <Check size={20} />
                      ) : (
                        <IconComponent size={20} />
                      )}
                    </div>
                    <div className="mt-2 w-32 text-center">
                      <p className={getLabelClasses(status)}>{step.label}</p>
                      <p className="mt-0.5 text-muted-foreground text-xs">
                        {step.description}
                      </p>
                    </div>
                  </Link>
                ) : (
                  <div
                    className={cn(
                      "group flex flex-col items-center transition-all duration-200"
                    )}
                  >
                    <div className={getStepClasses(status)}>
                      {status === 'completed' ? (
                        <Check size={20} />
                      ) : (
                        <IconComponent size={20} />
                      )}
                    </div>
                    <div className="mt-2 w-32 text-center">
                      <p className={getLabelClasses(status)}>{step.label}</p>
                      <p className="mt-0.5 text-muted-foreground text-xs">
                        {step.description}
                      </p>
                    </div>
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

        {/* Mobile: Simple progress bar and current step text */}
        <div className="md:hidden">
          {currentStepData && (
            <div className="mb-3 text-sm">
              <p className="font-medium text-foreground">
                {currentStepData.label}
              </p>
              <p className="text-muted-foreground">
                {currentStepData.description}
              </p>
            </div>
          )}
          <div className="mt-2 h-1.5 w-full rounded-full bg-border">
            <div
              className="h-1.5 rounded-full bg-primary transition-all duration-500 ease-out"
              style={{
                width: `${((currentStepNumber - 1) / (steps.length - 1)) * 100}%`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default WizardProgressIndicator;
