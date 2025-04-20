'use client';

import { Loader } from '@/components/global/loader';
import type { Course } from '@learnify/types';
import type { RefObject } from 'react';
import type { CourseContentValues } from '../schema';
import CourseContentForm from './course-content-form';

type CourseContentProps = {
  course: Course;
  onSubmit: (data: Partial<CourseContentValues>) => void;
  isLoading: boolean;
  formRef?: RefObject<HTMLFormElement | null>;
  onFormDirtyChange?: (isDirty: boolean) => void;
};

const CourseContent = ({
  course,
  onSubmit,
  isLoading,
  formRef,
  onFormDirtyChange,
}: CourseContentProps) => {
  if (isLoading) {
    return <Loader loading={true}>Loading course content...</Loader>;
  }

  const handleSubmit = (data: Partial<CourseContentValues>) => {
    onSubmit(data);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <CourseContentForm
        formRef={formRef}
        initialData={course}
        isLoading={isLoading}
        onSubmit={handleSubmit}
        onFormDirtyChange={onFormDirtyChange}
      />
    </div>
  );
};

export default CourseContent;
