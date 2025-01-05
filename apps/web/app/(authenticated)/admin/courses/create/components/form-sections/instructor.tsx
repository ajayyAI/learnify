'use client';

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import type { Control } from 'react-hook-form';
import { InstructorSelector } from '../instructor/instructor-selector';
import type { CourseFormValues } from '../types';

interface InstructorProps {
  control: Control<CourseFormValues>;
}

export function Instructor({ control }: InstructorProps) {
  return (
    <div className="space-y-6">
      <FormField
        control={control}
        name="instructorId"
        render={({ field: { value, onChange } }) => (
          <FormItem>
            <FormLabel>Select an Instructor</FormLabel>
            <FormControl>
              <InstructorSelector value={value} onChange={onChange} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
