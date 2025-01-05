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
import { MultiSelect } from '@learnify/design-system/components/ui/multi-select';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { useForm } from 'react-hook-form';
import * as z from 'zod';

const instructorFormSchema = z.object({
  bio: z.string().min(50, 'Bio must be at least 50 characters').max(500),
  expertise: z
    .array(z.string())
    .min(1, 'Select at least one area of expertise'),
  qualification: z.string().min(2, 'Qualification is required'),
  experience: z.number().min(0).max(50),
});

type InstructorFormValues = z.infer<typeof instructorFormSchema>;

const expertiseOptions = [
  { label: 'Web Development', value: 'web-development' },
  { label: 'Mobile Development', value: 'mobile-development' },
  { label: 'Data Science', value: 'data-science' },
  { label: 'Machine Learning', value: 'machine-learning' },
  { label: 'DevOps', value: 'devops' },
  { label: 'Cloud Computing', value: 'cloud-computing' },
  { label: 'Cybersecurity', value: 'cybersecurity' },
];

interface InstructorFormProps {
  onSubmit: (data: InstructorFormValues) => void;
  onCancel: () => void;
  defaultValues?: Partial<InstructorFormValues>;
}

export function InstructorForm({
  onSubmit,
  onCancel,
  defaultValues,
}: InstructorFormProps) {
  const form = useForm<InstructorFormValues>({
    resolver: zodResolver(instructorFormSchema),
    defaultValues: {
      bio: defaultValues?.bio ?? '',
      expertise: defaultValues?.expertise ?? [],
      qualification: defaultValues?.qualification ?? '',
      experience: defaultValues?.experience ?? 0,
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="bio"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Professional Bio</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Write a brief professional bio..."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="expertise"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Areas of Expertise</FormLabel>
              <FormControl>
                <MultiSelect
                  options={expertiseOptions}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Select areas of expertise"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="qualification"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Highest Qualification</FormLabel>
              <FormControl>
                <Input placeholder="e.g., MSc Computer Science" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="experience"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Years of Experience</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  {...field}
                  onChange={(e) =>
                    field.onChange(Number.parseInt(e.target.value))
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={onCancel} type="button">
            Cancel
          </Button>
          <Button type="submit">Save Profile</Button>
        </div>
      </form>
    </Form>
  );
}
