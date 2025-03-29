'use client';

import { Loader } from '@/components/global/loader';
import type { Course } from '@learnify/types';
import type { RefObject } from 'react';
import type { CourseContentValues } from './forms';
import CourseContentForm from './forms/course-content-form';

type CourseContentTabProps = {
  course: Course;
  onSubmit: (data: Partial<CourseContentValues>) => void;
  isLoading: boolean;
  formRef?: RefObject<HTMLFormElement | null>;
};

const CourseContentTab = ({
  course,
  onSubmit,
  isLoading,
  formRef,
}: CourseContentTabProps) => {
  if (isLoading) {
    return <Loader loading={true}>Loading course content...</Loader>;
  }

  const handleSubmit = (data: Partial<CourseContentValues>) => {
    onSubmit(data);
  };

  return (
    <div className="space-y-6">
      <CourseContentForm
        formRef={formRef}
        initialData={course}
        isLoading={isLoading}
        onSubmit={handleSubmit}
      />
    </div>
  );
};

export default CourseContentTab;
