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
import * as z from 'zod';

export const instructorFormSchema = z.object({
  fullName: z
    .string()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name must not exceed 100 characters')
    .regex(/^[a-zA-Z\s]*$/, 'Name can only contain letters and spaces'),
  headline: z
    .string()
    .min(10, 'Headline must be at least 10 characters')
    .max(100, 'Headline must not exceed 100 characters')
    .regex(/^[\w\s.,!?&-]*$/, 'Headline contains invalid characters'),
  biography: z
    .string()
    .min(100, 'Bio must be at least 100 characters')
    .max(1000, 'Bio must not exceed 1000 characters')
    .refine((val) => val.split(/\s+/).length >= 20, {
      message: 'Biography should contain at least 20 words',
    }),
  yearsOfExperience: z
    .number()
    .int('Years must be a whole number')
    .min(0, 'Experience cannot be negative')
    .max(50, 'Experience seems too high'),
  qualification: z
    .string()
    .min(2, 'Qualification must be at least 2 characters')
    .max(255, 'Qualification must not exceed 255 characters'),
});

export type InstructorFormValues = z.infer<typeof instructorFormSchema>;

interface InstructorFormProps {
  onSubmit: (data: InstructorFormValues) => void;
  onCancel: () => void;
  defaultValues?: Partial<InstructorFormValues>;
  isLoading?: boolean;
}

export function InstructorForm({
  onSubmit,
  onCancel,
  defaultValues,
  isLoading = false,
}: InstructorFormProps) {
  const form = useForm<InstructorFormValues>({
    resolver: zodResolver(instructorFormSchema),
    defaultValues: {
      fullName: defaultValues?.fullName ?? '',
      headline: defaultValues?.headline ?? '',
      biography: defaultValues?.biography ?? '',
      yearsOfExperience: defaultValues?.yearsOfExperience ?? 0,
      qualification: defaultValues?.qualification ?? '',
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full Name</FormLabel>
                <FormControl>
                  <Input
                    placeholder="John Doe"
                    {...field}
                    disabled={isLoading}
                    className="w-full"
                  />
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
                    disabled={isLoading}
                    className="w-full"
                  />
                </FormControl>
                <FormDescription>
                  A brief title that describes your expertise (100 chars max)
                </FormDescription>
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
                    className="min-h-[150px] w-full resize-none"
                    {...field}
                    disabled={isLoading}
                  />
                </FormControl>
                <FormDescription>
                  Write at least 100 characters about your experience and
                  teaching approach
                </FormDescription>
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
                      disabled={isLoading}
                      className="w-full"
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
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      {...field}
                      value={field.value === 0 ? '' : field.value}
                      defaultValue="1"
                      onKeyDown={(e) => {
                        // Prevent up/down arrows
                        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                          e.preventDefault();
                        }
                        // Allow: backspace, delete, tab, escape, enter
                        if (
                          [
                            'Backspace',
                            'Delete',
                            'Tab',
                            'Escape',
                            'Enter',
                          ].includes(e.key) ||
                          // Allow: Ctrl+A, Command+A
                          (['a', 'A'].includes(e.key) &&
                            (e.ctrlKey || e.metaKey)) ||
                          // Allow: home, end, left, right
                          ['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(
                            e.key
                          )
                        ) {
                          return;
                        }
                        // Ensure that it is a number and stop the keypress if not
                        if (
                          e.key === ' ' ||
                          Number.isNaN(Number(e.key)) ||
                          !e.key.match(/[0-9]/)
                        ) {
                          e.preventDefault();
                        }
                      }}
                      onChange={(e) => {
                        const value = e.target.value;
                        // Allow empty input to clear the field
                        if (value === '') {
                          field.onChange(0);
                          return;
                        }
                        // Parse the input value and enforce min/max constraints
                        const numValue = Number.parseInt(value, 10);
                        if (!Number.isNaN(numValue)) {
                          const boundedValue = Math.min(
                            Math.max(numValue, 0),
                            50
                          );
                          field.onChange(boundedValue);
                        }
                      }}
                      onBlur={(e) => {
                        // Ensure a minimum value of 1 on blur if the field is empty
                        if (!e.target.value) {
                          field.onChange(1);
                        }
                        field.onBlur();
                      }}
                      placeholder="Enter years"
                      disabled={isLoading}
                      className="w-full"
                      aria-describedby="yearsOfExperience-description"
                    />
                  </FormControl>
                  <FormDescription id="yearsOfExperience-description">
                    Enter a number between 1 and 50 years
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        <div className="flex justify-end space-x-2 pt-4">
          <Button
            variant="outline"
            onClick={onCancel}
            type="button"
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? 'Saving...' : 'Save Profile'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
