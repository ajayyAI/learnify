'use client';

import { Loader } from '@/components/global/loader';
import type { Course } from '@learnify/types';
import type { RefObject } from 'react';
import type { CourseInfoValues, CoursePricingValues } from '../schema';
import CourseInfoForm from './course-info-form';

type CourseInfoProps = {
  course: Course;
  onSubmit: (data: Partial<CourseInfoValues & CoursePricingValues>) => void;
  isLoading: boolean;
  isPending: boolean;
  formRef?: RefObject<HTMLFormElement | null>;
  onFormDirtyChange?: (isDirty: boolean) => void;
};

const CourseInfo = ({
  course,
  onSubmit,
  isLoading,
  isPending,
  formRef,
  onFormDirtyChange,
}: CourseInfoProps) => {
  if (isLoading) {
    return <Loader loading={true}>Loading course info...</Loader>;
  }

  return (
    <div className="mx-auto max-w-6xl rounded-md border p-4">
      <CourseInfoForm
        formId="course-info-form"
        formRef={formRef}
        initialData={course}
        isLoading={isPending}
        onSubmit={onSubmit}
        onFormDirtyChange={onFormDirtyChange}
      />
    </div>
  );
};

export default CourseInfo;
