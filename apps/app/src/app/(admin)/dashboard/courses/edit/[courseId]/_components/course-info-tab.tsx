'use client';

import { Loader } from '@/components/global/loader';
import type { Course } from '@learnify/types';
import type { RefObject } from 'react';
import type { CourseInfoValues, CoursePricingValues } from './forms';
import CourseInfoForm from './forms/course-info-form';

type CourseInfoTabProps = {
  course: Course;
  onSubmit: (data: Partial<CourseInfoValues & CoursePricingValues>) => void;
  isLoading: boolean;
  isPending: boolean;
  formRef?: RefObject<HTMLFormElement | null>;
};

const CourseInfoTab = ({
  course,
  onSubmit,
  isLoading,
  isPending,
  formRef,
}: CourseInfoTabProps) => {
  if (isLoading) {
    return <Loader loading={true}>Loading course info...</Loader>;
  }

  return (
    <div className="rounded-md p-4">
      <CourseInfoForm
        formId="course-info-form"
        formRef={formRef}
        initialData={course}
        isLoading={isPending}
        onSubmit={onSubmit}
      />
    </div>
  );
};

export default CourseInfoTab;
