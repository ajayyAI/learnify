'use client';

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { Input } from '@learnify/design-system/components/ui/input';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { Briefcase, FileText, Link as LinkIcon, User } from 'lucide-react';
import type { Control } from 'react-hook-form';
import type { CourseFormValues } from '../../types';

interface InstructorProps {
  control: Control<CourseFormValues>;
}

export function Instructor({ control }: InstructorProps) {
  return (
    <div className="space-y-6">
      <FormField
        control={control}
        name="instructor.name"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Instructor Name
            </FormLabel>
            <FormControl>
              <Input placeholder="Enter instructor name" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="instructor.title"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="flex items-center gap-2">
              <Briefcase className="h-4 w-4" />
              Title
            </FormLabel>
            <FormControl>
              <Input
                placeholder="e.g., Senior Software Engineer, Tech Lead"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="instructor.bio"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Bio
            </FormLabel>
            <FormControl>
              <Textarea
                placeholder="Tell students about your experience and expertise..."
                className="min-h-[150px] resize-none"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="instructor.website"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="flex items-center gap-2">
              <LinkIcon className="h-4 w-4" />
              Website (Optional)
            </FormLabel>
            <FormControl>
              <Input
                type="url"
                placeholder="e.g., https://yourwebsite.com"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
