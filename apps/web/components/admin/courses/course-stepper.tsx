'use client';

import { cn } from '@learnify/design-system/lib/utils';
import { Check } from 'lucide-react';

interface Step {
  id: number;
  name: string;
  description: string;
}

const steps: Step[] = [
  {
    id: 1,
    name: 'Basic Information',
    description: 'Course title, description, and category',
  },
  {
    id: 2,
    name: 'Course Details',
    description: 'Learning outcomes, requirements, and pricing',
  },
  {
    id: 3,
    name: 'Content Structure',
    description: 'Organize modules and chapters',
  },
];

interface CourseStepperProps {
  currentStep: number;
  completedSteps: number[];
}

export function CourseStepper({
  currentStep,
  completedSteps,
}: CourseStepperProps) {
  return (
    <nav aria-label="Progress">
      <ul className="space-y-4 md:flex md:space-x-8 md:space-y-0">
        {steps.map((step) => (
          <li key={step.name} className="md:flex-1">
            <div
              className={cn(
                'group flex flex-col border-l-4 py-2 pl-4 md:border-t-4 md:border-l-0 md:pt-4 md:pb-0 md:pl-0',
                currentStep === step.id
                  ? 'border-primary'
                  : completedSteps.includes(step.id)
                    ? 'border-success'
                    : 'border-border'
              )}
            >
              <span className="font-medium text-sm">
                <span className="flex items-center gap-2">
                  {completedSteps.includes(step.id) && (
                    <Check className="h-4 w-4 text-success" />
                  )}
                  Step {step.id}
                </span>
              </span>
              <span
                className={cn(
                  'font-semibold text-base',
                  currentStep === step.id
                    ? 'text-primary'
                    : completedSteps.includes(step.id)
                      ? 'text-success'
                      : 'text-muted-foreground'
                )}
              >
                {step.name}
              </span>
              <span className="text-muted-foreground text-sm">
                {step.description}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </nav>
  );
}
