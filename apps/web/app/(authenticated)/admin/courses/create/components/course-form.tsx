'use client';

import { getCategories } from '@/app/actions/courses';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card, CardContent } from '@learnify/design-system/components/ui/card';
import { Form } from '@learnify/design-system/components/ui/form';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { cn } from '@learnify/design-system/lib/utils';
import type { CourseCategory } from '@learnify/types';
import { Image } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useFormPersistence } from '../hooks/use-form-persistence';
import {
  type CourseFormValues,
  courseFormSchema,
  defaultValues,
} from '../types';
import { CourseStepper } from './course-stepper';
import { CurriculumManager } from './curriculum-manager';
import { BasicInfo } from './form-sections/basic-info';
import { Description } from './form-sections/description';
import { Instructor } from './form-sections/instructor';
import { ListManager } from './form-sections/list-manager';
import { Preview } from './form-sections/preview';

export function CourseForm() {
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const [persistedData, setPersistedData, clearPersistedData] =
    useFormPersistence('course-form-draft', defaultValues);

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: persistedData,
    mode: 'onChange',
  });

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data } = await getCategories();
        setCategories(Array.isArray(data.items) ? data.items : []);
      } catch (error) {
        console.error('Error fetching categories:', error);
        setCategories([]);
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    const subscription = form.watch((value) => {
      const timeoutId = setTimeout(() => {
        setIsSaving(true);
        setPersistedData(value as CourseFormValues);

        // Reset saving state after a brief delay
        const savingTimeoutId = setTimeout(() => {
          setIsSaving(false);
        }, 500);

        return () => {
          clearTimeout(savingTimeoutId);
        };
      }, 1000);

      return () => clearTimeout(timeoutId);
    });

    return () => subscription.unsubscribe();
  }, [form, setPersistedData]);

  const steps = [
    {
      label: 'Basic Info',
      validation: [
        'title',
        'level',
        'categoryId',
        'language',
        'estimatedDuration',
      ],
    },
    { label: 'Description', validation: ['description'] },
    { label: 'Media', validation: [] },
    { label: 'Requirements', validation: ['requirements'] },
    { label: 'What You Learn', validation: ['whatYouLearn'] },
    { label: 'Curriculum', validation: ['modules'] },
    {
      label: 'Instructor',
      validation: ['instructor.name', 'instructor.title', 'instructor.bio'],
    },
    { label: 'Preview', validation: [] },
  ];

  const handleNext = async () => {
    const validationFields = steps[currentStep]?.validation;
    if (
      !validationFields ||
      (await form.trigger(validationFields as Array<keyof CourseFormValues>))
    ) {
      setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
      setCompletedSteps((prev) => [...prev, currentStep]);
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => prev - 1);
  };

  const onSubmit = async (data: CourseFormValues) => {
    try {
      setIsSubmitting(true);
      // TODO: Implement course creation
      console.log('Form submitted:', data);
      clearPersistedData();
      toast.success('Course created successfully!');
    } catch (error) {
      console.error('Error submitting form:', error);
      toast.error('Failed to create course. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderMedia = () => (
    <div className="space-y-4">
      <div className="rounded-lg border-2 border-dashed p-12 text-center">
        <div className="mx-auto flex max-w-[420px] flex-col items-center justify-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
            <Image className="h-5 w-5" />
          </div>
          <p className="mt-4 text-muted-foreground text-sm">
            Course thumbnail upload coming soon
          </p>
        </div>
      </div>
    </div>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 0:
        return <BasicInfo control={form.control} categories={categories} />;
      case 1:
        return <Description control={form.control} />;
      case 2:
        return renderMedia();
      case 3:
        return (
          <ListManager
            control={form.control}
            watch={form.watch}
            setValue={form.setValue}
            fieldName="requirements"
            label="Course Requirements"
            placeholder="e.g., Basic understanding of HTML & CSS"
          />
        );
      case 4:
        return (
          <ListManager
            control={form.control}
            watch={form.watch}
            setValue={form.setValue}
            fieldName="whatYouLearn"
            label="What Students Will Learn"
            placeholder="e.g., Build responsive web applications"
          />
        );
      case 5:
        return (
          <CurriculumManager
            courseId="temp-id"
            initialModules={form
              .getValues('modules')
              .map((module, moduleIndex) => ({
                ...module,
                id: module.id || moduleIndex + 1,
                courseId: module.courseId || 'temp-id',
                order: module.order || moduleIndex + 1,
                chapters: module.chapters.map((chapter, chapterIndex) => ({
                  ...chapter,
                  id: chapter.id || chapterIndex + 1,
                  moduleId: chapter.moduleId || moduleIndex + 1,
                  order: chapter.order || chapterIndex + 1,
                })),
              }))}
            onUpdate={(modules) => {
              form.setValue('modules', modules, { shouldValidate: true });
            }}
          />
        );
      case 6:
        return <Instructor control={form.control} />;
      case 7:
        return <Preview watch={form.watch} />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4">
        <CourseStepper
          currentStep={currentStep}
          completedSteps={completedSteps}
        />
      </div>

      {/* Fixed saving indicator */}
      <div
        className={cn(
          'fixed top-4 right-4 z-10 flex items-center gap-2 rounded-md border bg-background/80 px-3 py-2 shadow-sm backdrop-blur-sm transition-opacity duration-200',
          isSaving ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
      >
        <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange-500" />
        <span className="text-muted-foreground text-sm">Saving changes...</span>
      </div>

      {/* Main form content */}
      <div className="mx-auto max-w-5xl space-y-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <Card>
              <CardContent className="pt-6">{renderCurrentStep()}</CardContent>
            </Card>

            <div className="-mx-4 md:-mx-6 sticky top-0 z-10 bg-background/80 px-4 py-4 backdrop-blur-sm md:px-6">
              <div className="flex items-center justify-end">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleBack}
                    disabled={currentStep === 0}
                  >
                    Back
                  </Button>
                  {currentStep === steps.length - 1 ? (
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? 'Creating Course...' : 'Create Course'}
                    </Button>
                  ) : (
                    <Button type="button" onClick={handleNext}>
                      Next
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
