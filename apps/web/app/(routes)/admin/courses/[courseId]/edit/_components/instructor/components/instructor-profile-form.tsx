'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { Input } from '@learnify/design-system/components/ui/input';
import { Switch } from '@learnify/design-system/components/ui/switch';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { useForm } from 'react-hook-form';
import type { InstructorFormData } from '../types';
import { instructorFormSchema } from '../types';

interface InstructorProfileFormProps {
  defaultValues?: InstructorFormData;
  onSubmit: (data: InstructorFormData) => void;
  onCancel: () => void;
  loading?: boolean;
}

export function InstructorProfileForm({
  defaultValues,
  onSubmit,
  onCancel,
  loading = false,
}: InstructorProfileFormProps) {
  const form = useForm<InstructorFormData>({
    resolver: zodResolver(instructorFormSchema),
    defaultValues: defaultValues || {
      instructorId: '',
      bio: null,
      title: null,
      featured: false,
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  value={field.value || ''}
                  placeholder="e.g. Senior Developer"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="bio"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Bio</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  value={field.value || ''}
                  placeholder="Enter instructor bio"
                  className="h-32 resize-none"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="featured"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
              <div className="space-y-0.5">
                <FormLabel>Featured Instructor</FormLabel>
                <div className="text-[0.8rem] text-muted-foreground">
                  Feature this instructor on the course landing page
                </div>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
