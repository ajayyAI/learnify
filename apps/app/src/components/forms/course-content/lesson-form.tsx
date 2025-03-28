import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@learnify/design-system/components/ui/button';
import { Loader } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { LEARNIFY_CONSTANTS } from '@/constants';
import type { CourseLesson } from '@/types/course';
import type { CourseLessonFormValues } from './schema';
import { CourseLessonSchema } from './schema';

interface CourseLessonFormProps {
  initialData?: Partial<CourseLesson>;
  onSubmit: (data: CourseLessonFormValues) => void;
  isProcessing?: boolean;
}

export const CourseLessonForm = ({
  initialData,
  onSubmit,
  isProcessing = false,
}: CourseLessonFormProps) => {
  const defaultValues: Partial<CourseLessonFormValues> = {
    title: initialData?.title || '',
    description: initialData?.description || '',
    displayOrder: initialData?.displayOrder || undefined,
    contentType: initialData?.contentType || undefined,
    content: initialData?.content || undefined,
    durationSeconds: initialData?.durationSeconds || undefined,
    isFreePreview: initialData?.isFreePreview || false,
  };

  const {
    handleSubmit,
    formState: { errors },
    register,
  } = useForm<CourseLessonFormValues>({
    resolver: zodResolver(CourseLessonSchema),
    defaultValues,
  });

  const handleFormSubmit = (data: CourseLessonFormValues) => {
    onSubmit(data);
  };

  // Helper function to map field names to form values
  const mapFieldNameToFormKey = (
    fieldName: string
  ): keyof CourseLessonFormValues => {
    if (fieldName === 'order') {
      return 'displayOrder';
    }
    if (fieldName === 'type') {
      return 'contentType';
    }
    if (fieldName === 'isPreview') {
      return 'isFreePreview';
    }
    if (fieldName === 'duration') {
      return 'durationSeconds';
    }
    return fieldName as keyof CourseLessonFormValues;
  };

  return (
    <form className="space-y-6" onSubmit={handleSubmit(handleFormSubmit)}>
      {LEARNIFY_CONSTANTS.courseLesson.map((field) => (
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
          {field.inputType === 'select' && (
            <select
              className="mb-1 w-full rounded border p-2"
              id={field.id}
              {...register(mapFieldNameToFormKey(field.name))}
            >
              <option value="">Select {field.label}</option>
              {field.options?.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}
          {errors[mapFieldNameToFormKey(field.name)] && (
            <p className="mt-1 text-red-500 text-xs">
              {errors[mapFieldNameToFormKey(field.name)]?.message as string}
            </p>
          )}
        </div>
      ))}

      <div className="flex justify-end">
        <Button disabled={isProcessing} type="submit">
          {isProcessing && <Loader className="mr-2" size={16} />}
          {initialData?.title ? 'Update Lesson' : 'Create Lesson'}
        </Button>
      </div>
    </form>
  );
};
