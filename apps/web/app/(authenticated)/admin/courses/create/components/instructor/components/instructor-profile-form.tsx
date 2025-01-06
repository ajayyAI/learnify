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
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import type React from 'react';
import { useForm } from 'react-hook-form';
import {
  type InstructorProfileFormData,
  instructorProfileSchema,
} from '../types';

interface InstructorProfileFormProps {
  defaultValues?: Partial<InstructorProfileFormData>;
  onSubmit: (data: InstructorProfileFormData) => Promise<void>;
  onCancel?: () => void;
  loading?: boolean;
  userId: string;
}

export function InstructorProfileForm({
  defaultValues,
  onSubmit,
  onCancel,
  loading = false,
  userId,
}: InstructorProfileFormProps) {
  const form = useForm<InstructorProfileFormData>({
    resolver: zodResolver(instructorProfileSchema),
    defaultValues: {
      userId,
      fullName: defaultValues?.fullName ?? '',
      headline: defaultValues?.headline ?? '',
      biography: defaultValues?.biography ?? '',
      yearsOfExperience: defaultValues?.yearsOfExperience ?? 0,
      qualification: defaultValues?.qualification ?? '',
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const isValid = await form.trigger();
    if (!isValid) return;

    const values = form.getValues();
    try {
      await onSubmit(values);
    } catch (error) {
      console.error('Error submitting form:', error);
    }
  };

  const handleCancel = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onCancel?.();
  };

  return (
    <Form {...form}>
      <form
        onSubmit={handleSubmit}
        className="space-y-6"
        onClick={(e) => e.stopPropagation()}
        onKeyUp={(e) => {
          if (e.key === 'Enter') {
            e.stopPropagation();
          }
        }}
      >
        <FormField
          control={form.control}
          name="fullName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full Name</FormLabel>
              <FormControl>
                <Input placeholder="John Doe" {...field} disabled={loading} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="headline"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Professional Headline</FormLabel>
              <FormControl>
                <Input
                  placeholder="Senior Web Developer & JavaScript Instructor"
                  {...field}
                  disabled={loading}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="biography"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Professional Biography</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Share your professional journey and teaching philosophy..."
                  className="min-h-[150px] resize-none"
                  {...field}
                  disabled={loading}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="qualification"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Highest Qualification</FormLabel>
                <FormControl>
                  <Input
                    placeholder="e.g., Master's in Computer Science"
                    {...field}
                    disabled={loading}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="yearsOfExperience"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Years of Experience</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    {...field}
                    onChange={(e) =>
                      field.onChange(e.target.valueAsNumber || 0)
                    }
                    min={0}
                    max={50}
                    disabled={loading}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end gap-4">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={loading}
            >
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={loading}>
            {loading ? 'Saving...' : 'Save Profile'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
