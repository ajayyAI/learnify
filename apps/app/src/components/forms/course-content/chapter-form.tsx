import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@learnify/design-system/components/ui/button';
import { Loader } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { LEARNIFY_CONSTANTS } from '@/constants';
import type { CourseChapter } from '@/types/course';
import type { CourseChapterFormValues } from './schema';
import { CourseChapterSchema } from './schema';

interface CourseChapterFormProps {
  initialData?: Partial<CourseChapter>;
  onSubmit: (data: CourseChapterFormValues) => void;
  isProcessing?: boolean;
}

export const CourseChapterForm = ({
  initialData,
  onSubmit,
  isProcessing = false,
}: CourseChapterFormProps) => {
  const defaultValues: Partial<CourseChapterFormValues> = {
    title: initialData?.title || '',
    description: initialData?.description || '',
    displayOrder: initialData?.displayOrder || undefined,
  };

  const {
    handleSubmit,
    formState: { errors },
    register,
  } = useForm<CourseChapterFormValues>({
    resolver: zodResolver(CourseChapterSchema),
    defaultValues,
  });

  const handleFormSubmit = (data: CourseChapterFormValues) => {
    onSubmit(data);
  };

  const mapFieldNameToFormKey = (
    fieldName: string
  ): keyof CourseChapterFormValues => {
    if (fieldName === 'order') {
      return 'displayOrder';
    }
    return fieldName as keyof CourseChapterFormValues;
  };

  return (
    <form className="space-y-6" onSubmit={handleSubmit(handleFormSubmit)}>
      {LEARNIFY_CONSTANTS.courseChapters.map((field) => (
        <div className="mb-4" key={field.id}>
          {field.label && (
            <label
              className="mb-1 block font-medium text-sm"
              htmlFor={field.id}
            >
              {field.label}
            </label>
          )}
          {field.inputType === 'input' && (
            <input
              className="mb-1 w-full rounded border p-2"
              id={field.id}
              placeholder={field.placeholder}
              type={field.type}
              {...register(mapFieldNameToFormKey(field.name))}
            />
          )}
          {field.inputType === 'textarea' && (
            <textarea
              className="mb-1 w-full rounded border p-2"
              id={field.id}
              placeholder={field.placeholder}
              rows={4}
              {...register(mapFieldNameToFormKey(field.name))}
            />
          )}
          {errors[mapFieldNameToFormKey(field.name)] && (
            <p className="mt-1 text-red-500 text-xs">
              {errors[mapFieldNameToFormKey(field.name)]?.message}
            </p>
          )}
        </div>
      ))}

      <div className="flex justify-end">
        <Button disabled={isProcessing} type="submit">
          {isProcessing && <Loader className="mr-2" size={16} />}
          {initialData?.title ? 'Update Chapter' : 'Create Chapter'}
        </Button>
      </div>
    </form>
  );
};
