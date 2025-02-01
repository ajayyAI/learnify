'use client';

import { getCourse } from '@/app/(server)/actions/course/admin';
import { getCategories } from '@/app/(server)/actions/course/categories';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card, CardContent } from '@learnify/design-system/components/ui/card';
import { Form } from '@learnify/design-system/components/ui/form';
import { toast } from '@learnify/design-system/components/ui/sonner';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@learnify/design-system/components/ui/tabs';
import {
  type Course,
  type CourseCategory,
  type CourseInstructor,
  CourseLevel,
} from '@learnify/types';
import { formatDistanceToNow } from 'date-fns';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

import { useCourseUpdate } from '@/hooks/use-course-update';
import { useDebouncedForm } from '@/hooks/use-debounced-form';
import { BasicInfo } from './_components/basic-info';
import { CourseDetails } from './_components/course-details';
import { Instructors } from './_components/instructor/instructors';
import { Media } from './_components/media';
import { Pricing } from './_components/pricing';
import { Sections } from './_components/sections/sections';
import EditCourseLoading from './loading';
import { type EditCourseFormValues, formSchema } from './schema';

const DEFAULT_TAB = 'basic';

export default function EditCoursePage() {
  const params = useParams();
  const router = useRouter();
  const [course, setCourse] = useState<Course | null>(null);
  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [activeTab, setActiveTab] = useState(DEFAULT_TAB);
  const [instructors, setInstructors] = useState<
    Omit<CourseInstructor, 'id'>[]
  >([]);

  const form = useForm<EditCourseFormValues>({
    resolver: zodResolver(formSchema),
    mode: 'onBlur', // Validate on blur
    reValidateMode: 'onBlur',
    defaultValues: {
      title: '',
      subtitle: null,
      description: null,
      categoryId: undefined,
      price: 0,
      discountPrice: null,
      level: CourseLevel.ALL_LEVELS,
      learningGoals: [],
      requirements: [],
      thumbnailId: null,
      previewVideoId: null,
    },
  });

  const {
    isUpdating,
    handleUpdateCourse,
    cleanup: cleanupCourseUpdate,
  } = useCourseUpdate({
    courseId: params.courseId as string,
    onSuccess: (data) => {
      setCourse((prev) => (prev ? { ...prev, ...data } : null));
    },
    onError: (error) => {
      if (
        error.message.includes('unauthorized') ||
        error.message.includes('network')
      ) {
        toast.error(error.message);
      }
    },
  });

  const { setFormState, lastSavedAt } = useDebouncedForm({
    form,
    onUpdate: async (changes) => {
      const updatedCourse = await handleUpdateCourse(changes);
      if (updatedCourse) {
        setCourse(updatedCourse);
      }
    },
    delay: 1000,
  });

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  const fetchData = useCallback(async () => {
    try {
      const [courseResponse, categoriesResponse] = await Promise.all([
        getCourse(params.courseId as string),
        getCategories(),
      ]);

      if (!courseResponse.success || !categoriesResponse.success) {
        toast.error(
          courseResponse.error?.message ||
            categoriesResponse.error?.message ||
            'Failed to load data'
        );
        return;
      }

      if (!courseResponse.data || !categoriesResponse.data) {
        toast.error('Failed to load data');
        return;
      }

      setCourse(courseResponse.data);
      setCategories(categoriesResponse.data.items);

      const formData: EditCourseFormValues = {
        title: courseResponse.data.title,
        subtitle: courseResponse.data.subtitle || null,
        description: courseResponse.data.description || null,
        categoryId: courseResponse.data.categoryId,
        price: Number(courseResponse.data.price),
        discountPrice: courseResponse.data.discountPrice
          ? Number(courseResponse.data.discountPrice)
          : null,
        level: courseResponse.data.level,
        learningGoals: courseResponse.data.learningGoals || [],
        requirements: courseResponse.data.requirements || [],
        thumbnailId: courseResponse.data.thumbnailId || null,
        previewVideoId: courseResponse.data.previewVideoId || null,
      };

      form.reset(formData);
      setFormState(formData);
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Error fetching course data:', error);
      toast.error('Failed to load course data');
    }
  }, [params.courseId, form, setFormState]);

  useEffect(() => {
    // biome-ignore lint/complexity/noVoid: <explanation>
    void fetchData();
    return () => {
      cleanupCourseUpdate();
    };
  }, [fetchData, cleanupCourseUpdate]);

  useEffect(() => {
    if (course?.instructors) {
      setInstructors(
        course.instructors.map((instructor) => ({
          instructorId: instructor.instructorId,
          bio: instructor.bio || null,
          title: instructor.title || null,
          featured: instructor.featured,
        }))
      );
    }
  }, [course?.instructors]);

  const handleSubmit = async (values: EditCourseFormValues) => {
    try {
      await handleUpdateCourse(values);
      router.refresh();
      router.push('/admin/courses');
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Error during form submission:', error);
    }
  };

  if (!course || !categories.length) {
    return <EditCourseLoading />;
  }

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
            onClick={form.handleSubmit(handleSubmit)}
            disabled={form.formState.isSubmitting || isUpdating}
          >
            Save & Exit
          </Button>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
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
                  <TabsContent value="basic">
                    <BasicInfo form={form} categories={categories} />
                  </TabsContent>

                  <TabsContent value="details">
                    <CourseDetails form={form} />
                  </TabsContent>

                  <TabsContent value="sections">
                    <Sections
                      sections={course.sections || []}
                      onSectionsChange={(sections) => {
                        setCourse((prev) =>
                          prev ? { ...prev, sections } : null
                        );
                      }}
                    />
                  </TabsContent>

                  <TabsContent value="media">
                    <Media control={form.control} setValue={form.setValue} />
                  </TabsContent>

                  <TabsContent value="pricing">
                    <Pricing form={form} />
                  </TabsContent>

                  <TabsContent value="instructors">
                    <Instructors
                      courseId={params.courseId as string}
                      initialInstructors={instructors}
                    />
                  </TabsContent>
                </div>
              </Tabs>
            </CardContent>
          </Card>
        </form>
      </Form>
    </div>
  );
}
