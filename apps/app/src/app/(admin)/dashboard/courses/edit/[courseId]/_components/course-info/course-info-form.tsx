'use client';

import { FormGenerator } from '@/components/global/form-generator';
import { Loader } from '@/components/global/loader';
import { LEARNIFY_CONSTANTS } from '@/constants';
import { useCategories } from '@/hooks/category';
import { useSelectOptions } from '@/hooks/select-options';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@learnify/design-system/components/ui/button';
import type { Course } from '@learnify/types';
import { isEqual } from 'lodash';
import { type RefObject, useCallback, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import {
  CourseInfoSchema,
  type CourseInfoValues,
  CoursePricingBaseSchema,
  type CoursePricingValues,
} from '../schema';

type Category = { id: string; name: string };

type CourseInfoFormProps = {
  initialData: Course;
  onSubmit: (data: Partial<CourseInfoValues & CoursePricingValues>) => void;
  isLoading: boolean;
  formId?: string;
  formRef?: RefObject<HTMLFormElement | null>;
  onFormDirtyChange?: (isDirty: boolean) => void;
};

const CourseInfoForm = ({
  initialData,
  onSubmit,
  isLoading,
  formId = 'course-info-form',
  formRef,
  onFormDirtyChange,
}: CourseInfoFormProps) => {
  const combinedSchema = CourseInfoSchema.merge(CoursePricingBaseSchema);

  const defaultValues = useMemo(
    () => ({
      title: initialData.title || '',
      subtitle: initialData.subtitle || '',
      description: initialData.description || '',
      categoryId: initialData.categoryId || initialData.category?.id || '',
      level: initialData.level,
      language: initialData.language || 'en',
      price: initialData.price?.toString() || '',
      salePrice: initialData.salePrice?.toString() || '',
      salePriceEndDate: initialData.salePriceEndDate
        ? new Date(initialData.salePriceEndDate)
        : null,
    }),
    [initialData]
  );

  const {
    register,
    control,
    formState: { errors, isDirty },
    handleSubmit,
    watch,
  } = useForm<CourseInfoValues & CoursePricingValues>({
    resolver: zodResolver(combinedSchema),
    defaultValues,
    mode: 'onChange',
  });

  useEffect(() => {
    onFormDirtyChange?.(isDirty);
  }, [isDirty, onFormDirtyChange]);

  const price = watch('price');
  const salePrice = watch('salePrice');
  const hasPriceError =
    price &&
    salePrice &&
    Number.parseFloat(salePrice) >= Number.parseFloat(price);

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

  const { basicInfoFields, pricingFields } = useMemo(() => {
    const basicInfoFields = LEARNIFY_CONSTANTS.courseEditForm
      .filter((field) =>
        [
          'title',
          'subtitle',
          'description',
          'categoryId',
          'level',
          'language',
        ].includes(field.name)
      )
      .map((field) => {
        if (field.name === 'categoryId') {
          return {
            ...field,
            options: categoryOptions,
          };
        }
        return field;
      });

    const pricingFields = LEARNIFY_CONSTANTS.courseEditForm.filter((field) =>
      ['price', 'salePrice', 'salePriceEndDate'].includes(field.name)
    );

    return { basicInfoFields, pricingFields };
  }, [categoryOptions]);

  const handleFormSubmit = useCallback(
    (formData: CourseInfoValues & CoursePricingValues) => {
      const updateData = Object.fromEntries(
        Object.entries(formData).filter(([key, value]) => {
          const typedKey = key as keyof typeof formData;
          return !isEqual(value, defaultValues[typedKey]);
        })
      ) as Partial<CourseInfoValues & CoursePricingValues>;

      if (Object.keys(updateData).length > 0) {
        onSubmit(updateData);
      }
    },
    [defaultValues, onSubmit]
  );

  return (
    <form
      className="space-y-6"
      data-dirty={isDirty ? 'true' : 'false'}
      id={formId}
      onSubmit={handleSubmit(handleFormSubmit)}
      ref={formRef}
    >
      <div className="grid grid-cols-1 gap-6">
        <div className="space-y-4 md:col-span-1">
          <h3 className="mb-4 font-medium text-lg">Basic Information</h3>
          {basicInfoFields.map((field) => (
            <FormGenerator
              key={field.id}
              {...field}
              control={control}
              errors={errors}
              register={register}
            />
          ))}
        </div>

        <div className="space-y-4 md:col-span-1">
          <h3 className="mb-4 font-medium text-lg">Pricing</h3>
          {pricingFields.map((field) => (
            <FormGenerator
              key={field.id}
              {...field}
              control={control}
              errors={errors}
              register={register}
            />
          ))}

          {hasPriceError && (
            <p className="text-destructive text-sm">
              Sale price must be less than regular price
            </p>
          )}
        </div>
      </div>

      {!formRef && (
        <Button
          className="w-full"
          disabled={isLoading || categoriesQuery.isLoading || !isDirty}
          type="submit"
        >
          <Loader loading={isLoading}>Save Changes</Loader>
        </Button>
      )}
    </form>
  );
};

export default CourseInfoForm;
