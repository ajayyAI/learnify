'use client';

import { FormGenerator } from '@/components/global/form-generator';
import { Loader } from '@/components/global/loader';
import { LEARNIFY_CONSTANTS } from '@/constants';
import { useCategories } from '@/hooks/category';
import { useSelectOptions } from '@/hooks/select-options';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@learnify/design-system/components/ui/button';
import type { Course } from '@learnify/types';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { type CourseCreateFormValues, CourseCreateSchema } from './schema';

type Category = { id: string; name: string };

type CourseCreateFormProps = {
  initialData?: Partial<Course>;
  onSubmit: (data: CourseCreateFormValues) => void;
  isLoading: boolean;
  submitText?: string;
};

const CourseCreateForm = ({
  initialData,
  onSubmit,
  isLoading,
  submitText = 'Create Course',
}: CourseCreateFormProps) => {
  const defaultValues = useMemo(
    () => ({
      title: initialData?.title || '',
      subtitle: initialData?.subtitle || '',
      categoryId: initialData?.categoryId || initialData?.category?.id || '',
      level: initialData?.level || undefined,
    }),
    [initialData]
  );

  const {
    register,
    control,
    formState: { errors },
    handleSubmit,
  } = useForm<CourseCreateFormValues>({
    resolver: zodResolver(CourseCreateSchema),
    defaultValues,
  });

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
      LEARNIFY_CONSTANTS.courseAddForm.map((field) => {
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
          control={control}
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

export default CourseCreateForm;
