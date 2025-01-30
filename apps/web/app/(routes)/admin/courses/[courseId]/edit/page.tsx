'use client';

import { getCourse, updateCourse } from '@/app/(server)/actions/course/admin';
import { getCategories } from '@/app/(server)/actions/course/categories';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card, CardContent } from '@learnify/design-system/components/ui/card';
import { Form } from '@learnify/design-system/components/ui/form';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@learnify/design-system/components/ui/tabs';
import { useToast } from '@learnify/design-system/components/ui/use-toast';
import {
  type Course,
  type CourseCategory,
  CourseLevel,
} from '@learnify/types';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

import { BasicInfo } from './_components/basic-info';
import { CourseDetails } from './_components/course-details';
import { Instructors } from './_components/instructor/instructors';
import { Media } from './_components/media';
import { Pricing } from './_components/pricing';
import { Sections } from './_components/sections/sections';
import { type EditCourseFormValues, formSchema } from './schema';

export default function EditCoursePage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const [course, setCourse] = useState<Course | null>(null);
  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [activeTab, setActiveTab] = useState('basic');

  const form = useForm<EditCourseFormValues>({
    resolver: zodResolver(formSchema),
    mode: 'onTouched',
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
      instructors: [],
    },
  });

  useEffect(() => {
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    const fetchData = async () => {
      try {
        const [courseResponse, categoriesResponse] = await Promise.all([
          getCourse(params.courseId as string),
          getCategories(),
        ]);

        if (!courseResponse.success || !categoriesResponse.success) {
          toast({
            variant: 'destructive',
            title: 'Error',
            description:
              courseResponse.error?.message ||
              categoriesResponse.error?.message,
          });
          return;
        }

        if (!courseResponse.data || !categoriesResponse.data) {
          toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Failed to load data',
          });
          return;
        }

        setCourse(courseResponse.data);
        setCategories(categoriesResponse.data.items);

        form.reset({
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
          instructors:
            courseResponse.data.instructors?.map((instructor) => ({
              instructorId: instructor.instructorId,
              bio: instructor.bio || undefined,
              title: instructor.title || undefined,
              featured: instructor.featured,
            })) || [],
        });
      } catch (_error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to load course data',
        });
      }
    };

    fetchData();
  }, [params.courseId, form, toast]);

  const onSubmit = async (values: EditCourseFormValues) => {
    try {
      const response = await updateCourse(params.courseId as string, values);

      if (!response.success) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: response.error?.message,
        });
        return;
      }

      toast({
        title: 'Success',
        description: 'Course updated successfully',
      });

      router.refresh();
      router.push('/admin/courses');
    } catch (_error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to update course',
      });
    }
  };

  if (!course || !categories.length) {
    return <div>Loading...</div>;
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
          <Button
            variant="outline"
            onClick={() => router.push('/admin/courses')}
          >
            Cancel
          </Button>
          <Button
            onClick={form.handleSubmit(onSubmit)}
            disabled={form.formState.isSubmitting}
          >
            Save Changes
          </Button>
        </div>
      </div>

      <Form {...form}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit(onSubmit)(e);
          }}
          className="space-y-6"
        >
          <Card>
            <CardContent className="p-6">
              <Tabs
                defaultValue="basic"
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
                      form={form}
                      courseId={params.courseId as string}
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
