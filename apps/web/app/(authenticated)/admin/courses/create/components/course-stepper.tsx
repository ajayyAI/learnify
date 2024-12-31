'use client';

import { ScrollArea } from '@learnify/design-system/components/ui/scroll-area';
import { cn } from '@learnify/design-system/lib/utils';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  FileText,
  Image,
  Info,
  ListTodo,
  Target,
} from 'lucide-react';

interface CourseStepperProps {
  currentStep: number;
  completedSteps: number[];
}

const steps = [
  {
    title: 'Basic Info',
    icon: Info,
    description: 'Course details',
  },
  {
    title: 'Description',
    icon: FileText,
    description: 'Overview',
  },
  {
    title: 'Media',
    icon: Image,
    description: 'Thumbnail',
  },
  {
    title: 'Requirements',
    icon: ListTodo,
    description: 'Prerequisites',
  },
  {
    title: 'Outcomes',
    icon: Target,
    description: 'Goals',
  },
  {
    title: 'Curriculum',
    icon: BookOpen,
    description: 'Content',
  },
  {
    title: 'Preview',
    icon: Eye,
    description: 'Review',
  },
];

export function CourseStepper({
  currentStep,
  completedSteps,
}: CourseStepperProps) {
  return (
    <ScrollArea className="relative w-full">
      <nav aria-label="Course creation progress" className="w-full py-2">
        <ol className="grid grid-cols-7 gap-2">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = currentStep === index;
            const isCompleted = completedSteps.includes(index);
            const isPrevious = currentStep > index;

            return (
              <li
                key={step.title}
                className={cn(
                  'relative flex flex-col items-center gap-2',
                  index !== steps.length - 1 &&
                    'after:absolute after:top-5 after:left-[calc(50%+1.25rem)] after:h-[2px] after:w-[calc(100%-2.5rem)] after:bg-muted-foreground/20',
                  (isActive || isCompleted || isPrevious) &&
                    index !== steps.length - 1 &&
                    'after:bg-primary'
                )}
              >
                <div
                  className={cn(
                    'relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 bg-background transition-colors',
                    isActive && 'border-primary ring-2 ring-primary/20',
                    (isCompleted || isPrevious) && 'border-primary bg-primary',
                    !isActive &&
                      !isCompleted &&
                      !isPrevious &&
                      'border-muted-foreground/20'
                  )}
                >
                  {isCompleted || isPrevious ? (
                    <CheckCircle2 className="h-5 w-5 text-primary-foreground" />
                  ) : (
                    <Icon
                      className={cn(
                        'h-5 w-5',
                        isActive && 'text-primary',
                        !isActive &&
                          !isCompleted &&
                          !isPrevious &&
                          'text-muted-foreground'
                      )}
                    />
                  )}
                </div>
                <div className="hidden flex-col items-center text-center md:flex">
                  <span
                    className={cn(
                      'font-medium text-sm',
                      (isActive || isCompleted || isPrevious) && 'text-primary',
                      !isActive &&
                        !isCompleted &&
                        !isPrevious &&
                        'text-muted-foreground'
                    )}
                  >
                    {step.title}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    {step.description}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </nav>
    </ScrollArea>
  );
}
