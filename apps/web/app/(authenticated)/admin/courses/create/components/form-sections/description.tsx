'use client';

import { RichTextEditor } from '@/components/editor/rich-text-editor';
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import type { Control } from 'react-hook-form';
import type { CourseFormValues } from '../../types';

interface DescriptionProps {
  control: Control<CourseFormValues>;
}

export function Description({ control }: DescriptionProps) {
  return (
    <div className="space-y-4">
      <FormField
        control={control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Course Description</FormLabel>
            <FormControl>
              <RichTextEditor
                value={field.value || ''}
                onChange={field.onChange}
                placeholder="Enter a detailed description of your course..."
              />
            </FormControl>
            <FormDescription>
              Use the editor to create a rich description of your course.
              Include what students will learn, your teaching approach, and why
              they should take this course.
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
