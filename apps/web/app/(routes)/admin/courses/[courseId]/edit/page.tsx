'use client';

import {
  EditCourseFormSchema,
  type EditCourseFormValues,
} from '@/app/(routes)/admin/courses/[courseId]/course-schema';
import { updateCourse } from '@/app/(server)/actions/course/admin';
import { getCourse } from '@/app/(server)/actions/course/admin';
import { getCategories } from '@/app/(server)/actions/course/categories';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card, CardContent } from '@learnify/design-system/components/ui/card';
import { Form } from '@learnify/design-system/components/ui/form';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { toast } from '@learnify/design-system/components/ui/sonner';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@learnify/design-system/components/ui/tabs';
import type { Course, CourseCategory } from '@learnify/types';
import { formatDistanceToNow } from 'date-fns';
import { debounce } from 'lodash';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { BasicInfo } from './_components/basic-info';
import { CourseDetails } from './_components/course-details';
import { Instructors } from './_components/instructor/instructors';
import { Media } from './_components/media';
import { Pricing } from './_components/pricing';
import { SectionsManager } from './_components/sections/sections';
import EditCourseLoading from './loading';

const DEFAULT_TAB = 'basic';

/**
 * Custom hook to auto-save partial form changes.
 *
 * It subscribes to form changes via watch() and debounces a save call
 * that computes dirty fields and calls updateCourse.
 * This version does not require the entire form to be valid,
 * so it auto-saves partial updates.
 */
function useAutoSave({
  form,
  courseId,
  onSave,
  setLastSavedAt,
  setIsUpdating,
}: {
  form: ReturnType<typeof useForm<EditCourseFormValues>>;
  courseId: string;
  onSave: (
    courseId: string,
    data: Partial<EditCourseFormValues>
  ) => Promise<{ success: boolean }>;
  setLastSavedAt: (date: Date) => void;
  setIsUpdating: (flag: boolean) => void;
}) {
  // Keep a ref to track the last saved values (used for change detection)
  const lastSavedDataRef = useRef(form.getValues());

  // Create a debounced save function that triggers 1 second after the user stops typing.
  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const debouncedSave = useCallback(
    debounce(async (currentValues: EditCourseFormValues) => {
      // Compute only the dirty (changed) fields
      const dirtyValues = getDirtyFields(
        form.formState.dirtyFields,
        currentValues
      );

      // Only attempt auto-save if the form is dirty.
      if (!form.formState.isDirty) return;

      // Merge the dirty changes into the last-saved snapshot:
      const mergedValues = { ...lastSavedDataRef.current, ...dirtyValues };

      // If nothing in the merged values has changed (compared to last saved), return.
      if (
        JSON.stringify(mergedValues) ===
        JSON.stringify(lastSavedDataRef.current)
      )
        return;

      setIsUpdating(true);
      try {
        // Call your API with only the dirty fields (or you could send mergedValues if your API expects the full object)
        const response = await onSave(courseId, dirtyValues);
        if (response.success) {
          setLastSavedAt(new Date());
          // Update our snapshot to the merged result so that further changes are compared correctly.
          lastSavedDataRef.current = mergedValues;
        }
      } catch (_error) {
        toast.error('Failed to save changes');
      } finally {
        setIsUpdating(false);
      }
    }, 1000),
    [courseId, form, onSave, setLastSavedAt, setIsUpdating, toast]
  );

  // Watch for form changes
  const watchedValues = form.watch();
  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    debouncedSave(form.getValues());
  }, [watchedValues, debouncedSave, form]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      debouncedSave.cancel();
    };
  }, [debouncedSave]);
}

export default function EditCoursePage() {
  const router = useRouter();
  const params = useParams();
  const courseId = params.courseId as string;

  const [course, setCourse] = useState<Course | null>(null);
  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [courseResponse, categoriesResponse] = await Promise.all([
          getCourse(courseId),
          getCategories(),
        ]);

        if (
          !courseResponse.success ||
          !categoriesResponse.success ||
          !categoriesResponse.data
        ) {
          throw new Error('Failed to load data');
        }

        setCourse(courseResponse.data as Course);
        setCategories(categoriesResponse.data.items as CourseCategory[]);
      } catch (_error) {
        toast.error('Failed to load course data');
        router.push('/admin/courses');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [courseId, router]);

  if (isLoading || !course) {
    return <EditCourseLoading />;
  }

  return (
    <CourseForm course={course} categories={categories} isLoading={isLoading} />
  );
}

function CourseForm({
  course,
  categories,
  isLoading,
}: {
  course: Course;
  categories: CourseCategory[];
  isLoading: boolean;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(DEFAULT_TAB);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const form = useForm<EditCourseFormValues>({
    resolver: zodResolver(EditCourseFormSchema),
    defaultValues: {
      title: course.title,
      subtitle: course.subtitle || '',
      description: course.description || '',
      categoryId: course.categoryId,
      price: course.price,
      discountPrice: course.discountPrice || null,
      level: course.level,
      learningGoals: course.learningGoals || [],
      requirements: course.requirements || [],
      thumbnailId: course.thumbnailId || null,
      previewVideoId: course.previewVideoId || null,
    },
    mode: 'onChange', // validate on change to update isValid as you type
  });

  // Final publish handler (full validation is required for publishing)
  const handlePublish = async (data: EditCourseFormValues) => {
    try {
      setIsUpdating(true);
      const response = await updateCourse(course.id, data);
      if (response.success) {
        toast.success('Course published successfully');
        router.push('/admin/courses');
      }
    } catch (_error) {
      toast.error('Failed to publish course');
    } finally {
      setIsUpdating(false);
    }
  };

  useAutoSave({
    form,
    courseId: course.id,
    onSave: updateCourse,
    setLastSavedAt,
    setIsUpdating,
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-3xl tracking-tight">Edit Course</h2>
          <p className="text-muted-foreground">
            Update your course details and content
          </p>
        </div>
        <div className="flex items-center gap-4">
          {isUpdating ? (
            <p className="animate-pulse text-muted-foreground text-sm">
              Saving changes...
            </p>
          ) : lastSavedAt ? (
            <p className="text-muted-foreground text-sm">
              Last saved {formatDistanceToNow(lastSavedAt, { addSuffix: true })}
            </p>
          ) : null}
          <Button
            variant="outline"
            onClick={() => router.push('/admin/courses')}
          >
            Cancel
          </Button>
          <Button
            onClick={form.handleSubmit(handlePublish)}
            disabled={form.formState.isSubmitting || isUpdating}
          >
            Publish Course
          </Button>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handlePublish)} className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <Tabs
                defaultValue={DEFAULT_TAB}
                value={activeTab}
                onValueChange={setActiveTab}
                className="w-full"
              >
                <TabsList className="w-full justify-start">
                  <TabsTrigger value="basic">Basic Info</TabsTrigger>
                  <TabsTrigger value="details">Course Details</TabsTrigger>
                  <TabsTrigger value="sections">Sections</TabsTrigger>
                  <TabsTrigger value="media">Media</TabsTrigger>
                  <TabsTrigger value="pricing">Pricing</TabsTrigger>
                  <TabsTrigger value="instructors">Instructors</TabsTrigger>
                </TabsList>

                <div className="mt-6">
                  {isLoading ? (
                    <div className="space-y-6">
                      <Skeleton className="h-[400px] w-full" />
                    </div>
                  ) : (
                    <>
                      <TabsContent value="basic">
                        <BasicInfo form={form} categories={categories} />
                      </TabsContent>
                      <TabsContent value="details">
                        <CourseDetails form={form} />
                      </TabsContent>
                      <TabsContent value="sections">
                        <SectionsManager courseId={course.id} />
                      </TabsContent>
                      <TabsContent value="media">
                        <Media
                          control={form.control}
                          setValue={form.setValue}
                        />
                      </TabsContent>
                      <TabsContent value="pricing">
                        <Pricing form={form} />
                      </TabsContent>
                      <TabsContent value="instructors">
                        <Instructors
                          courseId={course.id}
                          initialInstructors={
                            course?.instructors?.map((instructor) => ({
                              instructorId: instructor.instructorId,
                              bio: instructor?.instructor?.bio,
                              headline: instructor?.instructor?.headline,
                              image: instructor?.instructor?.image,
                            })) || []
                          }
                        />
                      </TabsContent>
                    </>
                  )}
                </div>
              </Tabs>
            </CardContent>
          </Card>
        </form>
      </Form>
    </div>
  );
}

/**
 * getDirtyFields helper:
 * Returns an object of only the dirty fields and their values.
 */
export function getDirtyFields<T extends Record<string, unknown>>(
  dirtyFields: Partial<Readonly<Record<keyof T, unknown>>>,
  values: T
): Partial<T> {
  return Object.keys(dirtyFields).reduce(
    (acc, key) => {
      const fieldKey = key as keyof T;

      // Handle array fields
      if (Array.isArray(dirtyFields[fieldKey])) {
        if (
          (dirtyFields[fieldKey] as unknown[]).some((dirty) => Boolean(dirty))
        ) {
          acc[fieldKey] = values[fieldKey];
        }
      }
      // Handle nested objects
      else if (
        typeof dirtyFields[fieldKey] === 'object' &&
        dirtyFields[fieldKey] !== null
      ) {
        const nestedDirty = getDirtyFields(
          dirtyFields[fieldKey] as Record<string, unknown>,
          values[fieldKey] as Record<string, unknown>
        );
        if (Object.keys(nestedDirty).length > 0) {
          acc[fieldKey] = nestedDirty as T[keyof T];
        }
      }
      // Handle primitive values
      else if (dirtyFields[fieldKey]) {
        acc[fieldKey] = values[fieldKey];
      }

      return acc;
    },
    {} as Partial<T>
  );
}
