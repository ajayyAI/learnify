'use client';

import { GlassModal } from '@/components/global/glass-modal';
import {
  useCourseById,
  useUpdateCourse,
  useUpdateCourseStatus,
} from '@/hooks/course';
import { Button } from '@learnify/design-system/components/ui/button';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@learnify/design-system/components/ui/tabs';
import { PublishStatus } from '@learnify/types';
import { BookOpen, Layers, Play, User, Users } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useRef, useState } from 'react';
import {
  CourseContent,
  CourseInfo,
  CourseInstructors,
  CourseMedia,
  CurriculumBuilder,
} from './_components';
import ValidationErrorList from './_components/error-list';
import type {
  CourseContentValues,
  CourseEditFormValues,
  CourseInfoValues,
  CoursePricingValues,
} from './_components/schema';

const EditCourse = () => {
  const params = useParams();
  const courseId = params.courseId as string;
  const [activeTab, setActiveTab] = useState('info');
  const formRef = useRef<HTMLFormElement>(null);
  const contentFormRef = useRef<HTMLFormElement>(null);
  const [formIsDirty, setFormIsDirty] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [showValidationModal, setShowValidationModal] = useState(false);

  const { data: course, isLoading } = useCourseById({
    courseId,
    options: { includeRelations: true },
  });

  const { handleSubmit: submitCourseUpdate, isPending } = useUpdateCourse({
    courseId,
  });

  const { updateStatus: publishCourse, isUpdating: isPublishing } =
    useUpdateCourseStatus({
      onValidationError: (errors) => {
        setValidationErrors(errors);
        setShowValidationModal(true);
      },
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

  // Track form dirty state from child components
  const handleFormDirtyChange = (isDirty: boolean) => {
    setFormIsDirty(isDirty);
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="flex w-full flex-col lg:flex-row">
          <div className="mb-6 w-full lg:mb-0 lg:w-48 lg:shrink-0">
            <div className="grid h-fit w-full grid-cols-5 gap-2 border bg-transparent lg:grid-cols-1 lg:space-y-2">
              {Array.from({ length: 5 }).map((_, idx) => (
                <Skeleton key={idx} className="h-8 w-full" />
              ))}
            </div>
          </div>
          <div className="w-full space-y-6 lg:pl-6">
            <div className="space-y-4 rounded-md border p-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-6 w-full" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const showUpdateButton = activeTab === 'info' || activeTab === 'content';
  const isButtonDisabled = isPending || isLoading || !formIsDirty;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      {/* Validation Error Modal */}
      <GlassModal
        title="Course Validation Failed"
        description="Please fix the following issues before publishing:"
        trigger={<span />} // Empty trigger as we control open state programmatically
        open={showValidationModal}
        onOpenChange={setShowValidationModal}
      >
        <ValidationErrorList
          errors={validationErrors}
          onClose={() => setShowValidationModal(false)}
        />
      </GlassModal>

      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-medium text-3xl">Edit Course</h1>
        <div className="flex space-x-2">
          {showUpdateButton && (
            <Button
              variant="secondary"
              className="disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isButtonDisabled}
              onClick={triggerFormSubmit}
            >
              {isPending ? 'Saving...' : 'Save'}
            </Button>
          )}
          <Button
            variant={
              course?.status === PublishStatus.PUBLISHED
                ? 'destructive'
                : 'default'
            }
            disabled={isPublishing || isLoading}
            onClick={() =>
              publishCourse({
                courseId,
                status:
                  course?.status === PublishStatus.PUBLISHED
                    ? PublishStatus.DRAFT
                    : PublishStatus.PUBLISHED,
              })
            }
          >
            {isPublishing
              ? course?.status === PublishStatus.PUBLISHED
                ? 'Unpublishing...'
                : 'Publishing...'
              : course?.status === PublishStatus.PUBLISHED
                ? 'Unpublish'
                : 'Publish'}
          </Button>
        </div>
      </div>

      {course && (
        <Tabs
          className="flex w-full flex-col lg:flex-row"
          defaultValue="info"
          onValueChange={(value) => {
            setActiveTab(value);
            setFormIsDirty(false); // Reset dirty state when changing tabs
          }}
          orientation="vertical"
          value={activeTab}
        >
          <div className="mt-2 mb-6 w-full lg:mb-0 lg:w-48 lg:shrink-0">
            <TabsList className="grid h-fit w-full grid-cols-5 border bg-transparent lg:grid-cols-1 lg:space-y-2">
              <TabsTrigger
                className="flex items-center justify-center data-[state=active]:bg-brand/10 data-[state=active]:text-brand lg:justify-start"
                value="info"
              >
                <BookOpen className="h-4 w-4 lg:mr-2" />
                <span className="hidden lg:inline">Course Info</span>
              </TabsTrigger>
              <TabsTrigger
                className="flex items-center justify-center data-[state=active]:bg-brand/10 data-[state=active]:text-brand lg:justify-start"
                value="content"
              >
                <Users className="h-4 w-4 lg:mr-2" />
                <span className="hidden lg:inline">Intended Learners</span>
              </TabsTrigger>
              <TabsTrigger
                className="flex items-center justify-center data-[state=active]:bg-brand/10 data-[state=active]:text-brand lg:justify-start"
                value="curriculum"
              >
                <Layers className="h-4 w-4 lg:mr-2" />
                <span className="hidden lg:inline">Curriculum</span>
              </TabsTrigger>
              <TabsTrigger
                className="flex items-center justify-center data-[state=active]:bg-brand/10 data-[state=active]:text-brand lg:justify-start"
                value="media"
              >
                <Play className="h-4 w-4 lg:mr-2" />
                <span className="hidden lg:inline">Media</span>
              </TabsTrigger>
              <TabsTrigger
                className="flex items-center justify-center data-[state=active]:bg-brand/10 data-[state=active]:text-brand lg:justify-start"
                value="instructors"
              >
                <User className="h-4 w-4 lg:mr-2" />
                <span className="hidden lg:inline">Instructors</span>
              </TabsTrigger>
            </TabsList>
          </div>
          <div className="w-full space-y-6 lg:pl-6">
            <TabsContent className="rounded-md border p-4" value="info">
              <CourseInfo
                course={course}
                formRef={formRef}
                isLoading={isLoading}
                isPending={isPending}
                onFormDirtyChange={handleFormDirtyChange}
                onSubmit={onSubmit}
              />
            </TabsContent>

            <TabsContent className="rounded-md border p-4" value="content">
              <CourseContent
                course={course}
                formRef={contentFormRef}
                isLoading={isLoading}
                onFormDirtyChange={handleFormDirtyChange}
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
              <CourseInstructors course={course} isLoading={isLoading} />
            </TabsContent>
          </div>
        </Tabs>
      )}
    </div>
  );
};

export default EditCourse;
