'use client';

import { getCategories } from '@/app/actions/courses';
import { useFormPersistence } from '@/hooks/use-form-persistence';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import { Form } from '@learnify/design-system/components/ui/form';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { cn } from '@learnify/design-system/lib/utils';
import type { CourseCategory } from '@learnify/types';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { CurriculumManager } from './curriculum-manager';
import { BasicInfo } from './form-sections/basic-info';
import { Description } from './form-sections/description';
import { Instructor } from './form-sections/instructor';
import { ListManager } from './form-sections/list-manager';
import { Media } from './form-sections/media';
import {
  type CourseFormValues,
  type Module,
  courseFormSchema,
  defaultValues,
} from './types';

export function CourseForm() {
  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
        // biome-ignore lint/suspicious/noConsole: <explanation>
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

  const onSubmit = async (data: CourseFormValues) => {
    try {
      setIsSubmitting(true);
      // TODO: Implement course creation
      console.log('Form submitted:', data);
      clearPersistedData();
      toast.success('Course created successfully', {
        description:
          'Your new course has been created and is ready for content.',
      });
    } catch (error) {
      console.error('Error submitting form:', error);
      toast.error('Failed to create course', {
        description:
          'There was an error creating your course. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCurriculumUpdate = useCallback(
    (modules: Module[]) => {
      form.setValue('modules', modules, { shouldValidate: true });
    },
    [form]
  );

  return (
    <div className="max-w-6xl py-8">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Auto-save indicator */}
          <div
            className={cn(
              'fixed top-4 right-4 z-10 flex items-center gap-2 rounded-md border bg-background/80 px-3 py-2 shadow-sm backdrop-blur-sm transition-opacity duration-200',
              isSaving ? 'opacity-100' : 'pointer-events-none opacity-0'
            )}
          >
            <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange-500" />
            <span className="text-muted-foreground text-sm">
              Saving changes...
            </span>
          </div>

          {/* Course Sections */}
          <div className="grid gap-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent>
                <BasicInfo control={form.control} categories={categories} />
              </CardContent>
            </Card>

            {/* Course Details */}
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Course Description</CardTitle>
                </CardHeader>
                <CardContent>
                  <Description control={form.control} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Instructor Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <Instructor control={form.control} />
                </CardContent>
              </Card>
            </div>

            {/* Requirements and Outcomes */}
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Course Requirements</CardTitle>
                </CardHeader>
                <CardContent>
                  <ListManager
                    control={form.control}
                    watch={form.watch}
                    setValue={form.setValue}
                    fieldName="requirements"
                    label="Prerequisites"
                    placeholder="e.g., Basic understanding of HTML & CSS"
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Learning Outcomes</CardTitle>
                </CardHeader>
                <CardContent>
                  <ListManager
                    control={form.control}
                    watch={form.watch}
                    setValue={form.setValue}
                    fieldName="whatYouLearn"
                    label="What Students Will Learn"
                    placeholder="e.g., Build responsive web applications"
                  />
                </CardContent>
              </Card>
            </div>

            {/* Media Section */}
            <Card>
              <CardHeader>
                <CardTitle>Course Media</CardTitle>
              </CardHeader>
              <CardContent>
                <Media control={form.control} setValue={form.setValue} />
              </CardContent>
            </Card>

            {/* Curriculum Section */}
            <Card>
              <CardHeader>
                <CardTitle>Course Curriculum</CardTitle>
              </CardHeader>
              <CardContent>
                <CurriculumManager
                  courseId="temp-id"
                  initialModules={form.getValues('modules')}
                  onUpdate={handleCurriculumUpdate}
                />
              </CardContent>
            </Card>
          </div>

          {/* Submit Button */}
          <div className="sticky bottom-0 z-10 flex justify-end bg-background/80 px-4 py-4 backdrop-blur-sm">
            <Button type="submit" size="lg" disabled={isSubmitting}>
              {isSubmitting ? 'Creating Course...' : 'Create Course'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
