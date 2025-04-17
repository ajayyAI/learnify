'use client';

import { Loader } from '@/components/global/loader';
import { useCourseById, useUpdateCourse } from '@/hooks/course';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@learnify/design-system/components/ui/tabs';
import { useParams } from 'next/navigation';
import { useRef, useState } from 'react';
import {
  CourseContent,
  CourseInfo,
  CourseInstructors,
  CourseMedia,
  CurriculumBuilder,
} from './_components';
import type {
  CourseContentValues,
  CourseEditFormValues,
  CourseInfoValues,
  CoursePricingValues,
} from './_components/forms';

const EditCourse = () => {
  const params = useParams();
  const courseId = params.courseId as string;
  const [activeTab, setActiveTab] = useState('info');
  const formRef = useRef<HTMLFormElement>(null);
  const contentFormRef = useRef<HTMLFormElement>(null);

  const { data: course, isLoading } = useCourseById({
    courseId,
    options: { includeRelations: true },
  });

  const { handleSubmit: submitCourseUpdate, isPending } = useUpdateCourse({
    courseId,
  });

  const onSubmit = (
    data: Partial<CourseInfoValues & CoursePricingValues & CourseContentValues>
  ) => {
    submitCourseUpdate(data as CourseEditFormValues);
  };

  const triggerFormSubmit = () => {
    if (activeTab === 'info' && formRef.current) {
      formRef.current.requestSubmit();
    } else if (activeTab === 'content' && contentFormRef.current) {
      contentFormRef.current.requestSubmit();
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[600px] items-center justify-center">
        <Loader loading={true}>Loading course data...</Loader>
      </div>
    );
  }

  const showUpdateButton = activeTab === 'info' || activeTab === 'content';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-medium text-3xl">Edit Course</h1>
        {showUpdateButton && (
          <Button
            className="bg-brand hover:bg-brand/90"
            disabled={isPending || isLoading}
            onClick={triggerFormSubmit}
          >
            {isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        )}
      </div>

      {course && (
        <Tabs
          className="w-full"
          defaultValue="info"
          onValueChange={setActiveTab}
          value={activeTab}
        >
          <TabsList className="mb-6 grid w-full max-w-3xl grid-cols-5">
            <TabsTrigger value="info">Course Info</TabsTrigger>
            <TabsTrigger value="content">Intended Learners</TabsTrigger>
            <TabsTrigger value="curriculum">Curriculum</TabsTrigger>
            <TabsTrigger value="media">Media</TabsTrigger>
            <TabsTrigger value="instructors">Instructors</TabsTrigger>
          </TabsList>

          <TabsContent className="rounded-md border p-4" value="info">
            <CourseInfo
              course={course}
              formRef={formRef}
              isLoading={isLoading}
              isPending={isPending}
              onSubmit={onSubmit}
            />
          </TabsContent>

          <TabsContent className="rounded-md border p-4" value="content">
            <CourseContent
              course={course}
              formRef={contentFormRef}
              isLoading={isLoading}
              onSubmit={onSubmit}
            />
          </TabsContent>

          <TabsContent className="rounded-md border p-4" value="media">
            <CourseMedia course={course} isLoading={isLoading} />
          </TabsContent>

          <TabsContent className="rounded-md border p-4" value="curriculum">
            <CurriculumBuilder />
          </TabsContent>

          <TabsContent className="rounded-md border p-4" value="instructors">
            <CourseInstructors />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};

export default EditCourse;
