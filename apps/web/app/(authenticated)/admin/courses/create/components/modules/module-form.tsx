'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { Input } from '@learnify/design-system/components/ui/input';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type { Module } from '../types';

const moduleFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
});

type ModuleFormValues = z.infer<typeof moduleFormSchema>;

interface ModuleFormProps {
  module?: Module;
  onSubmit: (data: ModuleFormValues) => void;
  onCancel: () => void;
}

export function ModuleForm({ module, onSubmit, onCancel }: ModuleFormProps) {
  const form = useForm<ModuleFormValues>({
    resolver: zodResolver(moduleFormSchema),
    defaultValues: {
      title: module?.title || '',
      description: module?.description || '',
    },
  });

  const handleSubmit = async (data: ModuleFormValues) => {
    try {
      onSubmit(data);
      form.reset();
    } catch (error) {
      console.error('Error submitting module form:', error);
    }
  };

  return (
    <Form {...form}>
      <div className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="Enter module title" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter module description"
                  className="min-h-[100px] resize-none"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Add details about what students will learn in this module
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" onClick={form.handleSubmit(handleSubmit)}>
            {module ? 'Update Module' : 'Add Module'}
          </Button>
        </div>
      </div>
    </Form>
  );
}
