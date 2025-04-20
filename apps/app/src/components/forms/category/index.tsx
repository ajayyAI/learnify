'use client';

import { FormGenerator } from '@/components/global/form-generator';
import { Loader } from '@/components/global/loader';
import { LEARNIFY_CONSTANTS } from '@/constants';
import { useCategoryForm } from '@/hooks/category';
import { Button } from '@learnify/design-system/components/ui/button';
import type { Category } from '@learnify/types';
import type { CategoryFormValues } from './schema';

type CategoryFormProps = {
  initialData?: Category;
  onSubmit: (data: CategoryFormValues) => void;
  isLoading: boolean;
  submitText?: string;
};

const CategoryForm = ({
  initialData,
  onSubmit,
  isLoading,
  submitText = 'Save Changes',
}: CategoryFormProps) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useCategoryForm(initialData);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">
      {LEARNIFY_CONSTANTS.categoryForm.map((field) => (
        <FormGenerator
          {...field}
          key={field.id}
          register={register}
          errors={errors}
          lines={field.name === 'description' ? 3 : undefined}
        />
      ))}
      <Button
        type="submit"
        className="w-full"
        disabled={isLoading || (initialData ? !isDirty : false)}
      >
        <Loader loading={isLoading}>{submitText}</Loader>
      </Button>
    </form>
  );
};

export default CategoryForm;
