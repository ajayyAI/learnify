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
  User,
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
    title: 'Instructor',
    icon: User,
    description: 'Details',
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
      <nav aria-label="Course creation progress" className="w-full p-4 md:py-2">
        <ol className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-8 md:gap-2">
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
                    'after:absolute after:top-5 after:left-[calc(50%+1.25rem)] after:hidden after:h-[2px] after:w-[calc(100%-2.5rem)] after:bg-muted-foreground/20 md:after:block',
                  (isActive || isCompleted || isPrevious) &&
                    index !== steps.length - 1 &&
                    'after:bg-orange-500'
                )}
              >
                <div
                  className={cn(
                    'relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 bg-background transition-colors',
                    isActive && 'border-orange-500 ring-2 ring-orange-500/20',
                    (isCompleted || isPrevious) &&
                      'border-orange-500 bg-orange-500',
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
                        isActive && 'text-orange-500',
                        !isActive &&
                          !isCompleted &&
                          !isPrevious &&
                          'text-muted-foreground/40'
                      )}
                    />
                  )}
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span
                    className={cn(
                      'font-medium text-xs md:text-sm',
                      (isActive || isCompleted || isPrevious) &&
                        'text-foreground',
                      !isActive &&
                        !isCompleted &&
                        !isPrevious &&
                        'text-muted-foreground'
                    )}
                  >
                    {step.title}
                  </span>
                  <span className="hidden text-muted-foreground text-xs md:block">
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
