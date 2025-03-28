'use client';

import { FormGenerator } from '@/components/global/form-generator';
import { Loader } from '@/components/global/loader';
import { LEARNIFY_CONSTANTS } from '@/constants';
import { useCategories } from '@/hooks/category';
import { useCourseForm } from '@/hooks/course';
import { useSelectOptions } from '@/hooks/select-options';
import { Button } from '@learnify/design-system/components/ui/button';
import type { Course } from '@learnify/types';
import { useMemo } from 'react';
import type { CourseFormValues } from './schema';

type Category = { id: string; name: string };

type CourseFormProps = {
  initialData?: Course;
  onSubmit: (data: CourseFormValues) => void;
  isLoading: boolean;
  submitText?: string;
};

const CourseForm = ({
  initialData,
  onSubmit,
  isLoading,
  submitText = 'Save Changes',
}: CourseFormProps) => {
  const { register, errors, handleSubmit } = useCourseForm(initialData);
  const categoriesQuery = useCategories();

  const { options: categoryOptions } = useSelectOptions({
    query: categoriesQuery,
    getOption: (cat: Category) => ({
      value: cat.id,
      label: cat.name,
      id: cat.id,
      disabled: false,
    }),
    placeholderLabel: 'Select a category',
    lazy: true,
  });

  const formFields = useMemo(
    () =>
      LEARNIFY_CONSTANTS.courseForm.map((field) => {
        if (field.name === 'categoryId') {
          return {
            ...field,
            options: categoryOptions,
          };
        }
        return field;
      }),
    [categoryOptions]
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">
      {formFields.map((field) => (
        <FormGenerator
          key={field.id}
          {...field}
          register={register}
          errors={errors}
        />
      ))}
      <Button
        type="submit"
        className="w-full"
        disabled={isLoading || categoriesQuery.isLoading}
      >
        <Loader loading={isLoading}>{submitText}</Loader>
      </Button>
    </form>
  );
};

export default CourseForm;
