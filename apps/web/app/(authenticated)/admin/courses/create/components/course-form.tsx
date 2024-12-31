'use client';

import { getCategories } from '@/app/actions/courses';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card, CardContent } from '@learnify/design-system/components/ui/card';
import { Form } from '@learnify/design-system/components/ui/form';
import { Image } from 'lucide-react';
import { ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useFormPersistence } from '../hooks/use-form-persistence';
import { useHistory } from '../hooks/use-history';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { CourseStepper } from './course-stepper';
import { CurriculumManager } from './curriculum-manager';
import { BasicInfo } from './form-sections/basic-info';
import { Description } from './form-sections/description';
import { ListManager } from './form-sections/list-manager';
import { Preview } from './form-sections/preview';
import { courseFormSchema, defaultValues, type CourseFormValues } from '../types';
import type { CourseCategory } from '@learnify/types';

export function CourseForm() {
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const [persistedData, setPersistedData, clearPersistedData] = useFormPersistence(
    'course-form-draft',
    defaultValues
  );

  const history = useHistory(persistedData);

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: persistedData,
    mode: 'onChange',
  });

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data } = await getCategories();
        setCategories(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Error fetching categories:', error);
        setCategories([]);
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    const subscription = form.watch((value) => {
      setIsSaving(true);
      const timeoutId = setTimeout(() => {
        setPersistedData(value as CourseFormValues);
        history.set(value as CourseFormValues);
        setIsSaving(false);
      }, 1000);

      return () => clearTimeout(timeoutId);
    });

    return () => subscription.unsubscribe();
  }, [form, setPersistedData, history]);

  const steps = [
    { label: 'Basic Info', validation: ['title', 'level', 'categoryId', 'language', 'estimatedDuration'] },
    { label: 'Description', validation: ['description'] },
    { label: 'Media', validation: [] },
    { label: 'Requirements', validation: ['requirements'] },
    { label: 'What You Learn', validation: ['whatYouLearn'] },
    { label: 'Curriculum', validation: ['modules'] },
    { label: 'Preview', validation: [] },
  ];

  const handleNext = async () => {
    const validationFields = steps[currentStep]?.validation;
    if (!validationFields || (await form.trigger(validationFields as Array<keyof CourseFormValues>))) {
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
            initialModules={form.getValues('modules').map((module, moduleIndex) => ({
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
        return <Preview watch={form.watch} />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4">
        <CourseStepper currentStep={currentStep} completedSteps={completedSteps} />
        <div className="flex items-center justify-end gap-4 border-t pt-4">
          {isSaving && (
            <span className="text-muted-foreground text-sm">Saving...</span>
          )}
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={history.undo}
              disabled={!history.canUndo}
            >
              Undo
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={history.redo}
              disabled={!history.canRedo}
            >
              Redo
            </Button>
          </div>
        </div>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardContent className="pt-6">
              {renderCurrentStep()}
            </CardContent>
          </Card>

          <div className="flex justify-end gap-2">
            {currentStep > 0 && (
              <Button type="button" variant="outline" onClick={handleBack}>
                Back
              </Button>
            )}
            {currentStep === 6 ? (
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Publishing...' : 'Publish Course'}
              </Button>
            ) : (
              <Button type="button" onClick={handleNext}>
                Next
                <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            )}
          </div>
        </form>
      </Form>
    </div>
  );
}
