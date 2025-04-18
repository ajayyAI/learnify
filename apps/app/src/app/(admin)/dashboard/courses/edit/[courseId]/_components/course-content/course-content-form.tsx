'use client';

import { Loader } from '@/components/global/loader';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import { Input } from '@learnify/design-system/components/ui/input';
import type { Course } from '@learnify/types';
import { isEqual } from 'lodash';
import { Plus, Trash2 } from 'lucide-react';
import type React from 'react';
import { type RefObject, useCallback, useEffect, useMemo, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import {
  CourseContentSchema,
  type CourseContentValues,
  ItemValidation,
} from '../schema';

type CourseContentFormProps = {
  initialData: Course;
  onSubmit: (data: Partial<CourseContentValues>) => void;
  isLoading: boolean;
  formRef?: RefObject<HTMLFormElement | null>;
  onFormDirtyChange?: (isDirty: boolean) => void;
};

const CourseContentForm = ({
  initialData,
  onSubmit,
  isLoading,
  formRef,
  onFormDirtyChange,
}: CourseContentFormProps) => {
  const objectiveInputRef = useRef<HTMLInputElement | null>(null);
  const prerequisiteInputRef = useRef<HTMLInputElement | null>(null);

  const defaultValues = useMemo(
    () => ({
      learningObjectives: initialData?.learningObjectives || [],
      prerequisites: initialData?.prerequisites || [],
    }),
    [initialData?.learningObjectives, initialData?.prerequisites]
  );

  const {
    handleSubmit,
    formState: { errors, isDirty },
    setValue,
    control,
    setError,
    clearErrors,
  } = useForm<CourseContentValues>({
    resolver: zodResolver(CourseContentSchema),
    defaultValues,
    mode: 'onChange',
  });

  const formValues = useWatch({ control });

  // Notify parent component about form dirty state changes
  useEffect(() => {
    onFormDirtyChange?.(isDirty);
  }, [isDirty, onFormDirtyChange]);

  const addItem = useCallback(
    (
      fieldName: keyof CourseContentValues,
      inputValue: string,
      ref: RefObject<HTMLInputElement | null>
    ): void => {
      const result = ItemValidation.safeParse(inputValue);
      if (!result.success) {
        const errorMessage = result.error.errors[0]?.message || 'Invalid input';
        setError(fieldName, { type: 'manual', message: errorMessage });
        return;
      }

      setValue(fieldName, [...(formValues[fieldName] || []), inputValue], {
        shouldDirty: true,
        shouldValidate: true,
      });

      if (ref.current) {
        ref.current.value = '';
        ref.current.focus();
      }

      clearErrors(fieldName);
    },
    [formValues, setValue, setError, clearErrors]
  );

  const removeItem = useCallback(
    (fieldName: keyof CourseContentValues, index: number): void => {
      setValue(
        fieldName,
        (formValues[fieldName] || []).filter((_, i) => i !== index),
        { shouldDirty: true, shouldValidate: true }
      );
    },
    [formValues, setValue]
  );

  const handleFormSubmit = useCallback(
    (data: CourseContentValues): void => {
      const updateData = Object.fromEntries(
        Object.entries(data).filter(([key, value]) => {
          const typedKey = key as keyof typeof data;
          return !isEqual(value, defaultValues[typedKey]);
        })
      ) as Partial<CourseContentValues>;

      if (Object.keys(updateData).length > 0) {
        onSubmit(updateData);
      }
    },
    [defaultValues, onSubmit]
  );

  const handleKeyDown = useCallback(
    (
      e: React.KeyboardEvent<HTMLInputElement>,
      fieldName: keyof CourseContentValues,
      ref: RefObject<HTMLInputElement | null>
    ): void => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addItem(fieldName, e.currentTarget.value, ref);
      }
    },
    [addItem]
  );

  if (isLoading) {
    return <Loader loading={true}>Loading course content...</Loader>;
  }

  return (
    <form
      className="grid grid-cols-1 gap-8 md:grid-cols-2"
      onSubmit={handleSubmit(handleFormSubmit)}
      ref={formRef}
      data-dirty={isDirty ? 'true' : 'false'}
    >
      <Card>
        <CardHeader>
          <CardTitle>Learning Objectives</CardTitle>
          <CardDescription>
            What will students learn in your course?
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex space-x-2">
            <Input
              className="flex-1"
              placeholder="Add a learning objective"
              ref={objectiveInputRef}
              onKeyDown={(e) =>
                handleKeyDown(e, 'learningObjectives', objectiveInputRef)
              }
            />
            <Button
              onClick={() => {
                if (objectiveInputRef.current) {
                  addItem(
                    'learningObjectives',
                    objectiveInputRef.current.value,
                    objectiveInputRef
                  );
                }
              }}
              size="icon"
              type="button"
              variant="outline"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {errors.learningObjectives && (
            <p className="text-destructive text-sm">
              {errors.learningObjectives.message ||
                'At least one learning objective is required'}
            </p>
          )}

          <div className="space-y-2">
            {formValues.learningObjectives?.map((objective, index) => (
              <div
                key={`objective-${index}`}
                className="flex items-center justify-between rounded-md border bg-muted/40 p-2"
              >
                <p className="text-sm">{objective}</p>

                <Button
                  onClick={() => removeItem('learningObjectives', index)}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                </Button>
              </div>
            ))}

            {(!formValues.learningObjectives ||
              formValues.learningObjectives.length === 0) && (
              <p className="text-muted-foreground text-sm">
                No learning objectives added yet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Prerequisites</CardTitle>
          <CardDescription>
            What should students know before taking your course?
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex space-x-2">
            <Input
              className="flex-1"
              placeholder="Add a prerequisite"
              ref={prerequisiteInputRef}
              onKeyDown={(e) =>
                handleKeyDown(e, 'prerequisites', prerequisiteInputRef)
              }
            />
            <Button
              onClick={() => {
                if (prerequisiteInputRef.current) {
                  addItem(
                    'prerequisites',
                    prerequisiteInputRef.current.value,
                    prerequisiteInputRef
                  );
                }
              }}
              size="icon"
              type="button"
              variant="outline"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {errors.prerequisites && (
            <p className="text-destructive text-sm">
              {errors.prerequisites.message}
            </p>
          )}

          <div className="space-y-2">
            {formValues.prerequisites?.map((prerequisite, index) => (
              <div
                key={`prereq-${index}`}
                className="flex items-center justify-between rounded-md border bg-muted/40 p-2"
              >
                <p className="text-sm">{prerequisite}</p>

                <Button
                  onClick={() => removeItem('prerequisites', index)}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                </Button>
              </div>
            ))}

            {(!formValues.prerequisites ||
              formValues.prerequisites.length === 0) && (
              <p className="text-muted-foreground text-sm">
                No prerequisites added yet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </form>
  );
};

export default CourseContentForm;
