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
import { Switch } from '@learnify/design-system/components/ui/switch';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { Save, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type { Chapter } from '../types';

const chapterFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  isPreview: z.boolean().default(false),
});

type ChapterFormValues = z.infer<typeof chapterFormSchema>;

interface ChapterFormProps {
  moduleId: string;
  onSubmit: (values: ChapterFormValues) => void;
  onCancel: () => void;
  initialData?: Chapter;
}

export function ChapterForm({
  moduleId,
  onSubmit,
  onCancel,
  initialData,
}: ChapterFormProps) {
  const form = useForm<ChapterFormValues>({
    resolver: zodResolver(chapterFormSchema),
    defaultValues: {
      title: initialData?.title || '',
      description: initialData?.description || '',
      isPreview: initialData?.isPreview || false,
    },
  });

  const handleSubmit = async (data: ChapterFormValues) => {
    try {
      onSubmit(data);
      form.reset();
    } catch (error) {
      console.error('Error submitting chapter form:', error);
    }
  };

  return (
    <Form {...form}>
      <div className="space-y-4 rounded-lg border bg-card p-4">
        {/* Desktop Form */}
        <div className="hidden space-y-4 sm:block">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Chapter title" />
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
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea {...field} placeholder="Chapter description" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="isPreview"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Preview Chapter</FormLabel>
                  <FormDescription>
                    Make this chapter available for preview
                  </FormDescription>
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

          <div className="flex items-center gap-2">
            <Button type="button" onClick={form.handleSubmit(handleSubmit)}>
              <Save className="mr-2 h-4 w-4" />
              Save Chapter
            </Button>
            <Button type="button" variant="outline" onClick={onCancel}>
              <X className="mr-2 h-4 w-4" />
              Cancel
            </Button>
          </div>
        </div>

        {/* Mobile Form */}
        <div className="space-y-3 sm:hidden">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Input {...field} placeholder="Chapter title" />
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
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="Chapter description"
                    className="min-h-[100px]"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="isPreview"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between py-2">
                <FormLabel className="font-normal text-sm">
                  Preview Chapter
                </FormLabel>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />

          <div className="flex flex-col gap-2 pt-2">
            <Button
              type="button"
              onClick={form.handleSubmit(handleSubmit)}
              className="w-full"
            >
              <Save className="mr-2 h-4 w-4" />
              Save
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="w-full"
            >
              <X className="mr-2 h-4 w-4" />
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </Form>
  );
}
