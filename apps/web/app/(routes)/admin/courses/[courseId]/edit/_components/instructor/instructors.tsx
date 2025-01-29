'use client';

import { getInstructorProfile } from '@/app/(server)/actions/users';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import { Checkbox } from '@learnify/design-system/components/ui/checkbox';
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { toast } from '@learnify/design-system/components/ui/use-toast';
import { Trash2 } from 'lucide-react';
import { type UseFormReturn, useFieldArray } from 'react-hook-form';
import type { EditCourseFormValues } from '../../schema';
import { InstructorSelector } from './components/instructor-selector';
import { useInstructorState } from './hooks/use-instructor-state';

interface InstructorsProps {
  form: UseFormReturn<EditCourseFormValues>;
  courseId: string;
}

export function Instructors({ form, courseId }: InstructorsProps) {
  const instructors = form.watch('instructors') || [];
  const instructorIds = instructors.map((i) => i.instructorId).filter(Boolean);

  const { instructors: instructorProfiles, loading } = useInstructorState({
    courseId,
    instructorIds,
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'instructors',
  });

  const handleInstructorSelect = async (
    instructorId: string,
    index: number
  ) => {
    try {
      const currentInstructors = form.getValues('instructors') || [];

      // Check if instructor is already added
      const isDuplicate = currentInstructors.some(
        (instructor, idx) =>
          instructor.instructorId === instructorId && idx !== index
      );

      if (isDuplicate) {
        toast({
          title: 'Error',
          description: 'This instructor is already added to the course',
          variant: 'destructive',
        });
        return;
      }

      const response = await getInstructorProfile(instructorId);

      if (response.success && response.data) {
        currentInstructors[index] = {
          instructorId: response.data.id,
          bio: '',
          title: '',
          featured: false,
        };

        form.setValue('instructors', currentInstructors);
      } else {
        toast({
          title: 'Error',
          description:
            response.error?.message || 'Failed to load instructor details',
          variant: 'destructive',
        });
      }
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Error selecting instructor:', error);
      toast({
        title: 'Error',
        description: 'An unexpected error occurred',
        variant: 'destructive',
      });
    }
  };

  const handleRemoveInstructor = (index: number) => {
    const instructor = instructorProfiles[fields[index]?.instructorId];
    const name = instructor?.name || instructor?.email || 'instructor';

    remove(index);
    toast({
      title: 'Instructor Removed',
      description: `${name} has been removed from the course`,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Course Instructors</CardTitle>
        <CardDescription>
          Add and manage instructors for this course
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {fields.length === 0 ? (
          <div className="py-6 text-center text-muted-foreground text-sm">
            No instructors added yet. Click the button below to add an
            instructor.
          </div>
        ) : (
          fields.map((field, index) => {
            const instructor = instructorProfiles[field.instructorId];

            return (
              <div
                key={field.id}
                className="relative space-y-4 rounded-lg border p-4"
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                  onClick={() => handleRemoveInstructor(index)}
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="sr-only">Remove instructor</span>
                </Button>

                <FormField
                  control={form.control}
                  name={`instructors.${index}.instructorId`}
                  render={({ field: instructorField }) => (
                    <FormItem>
                      <FormLabel>Instructor</FormLabel>
                      <FormControl>
                        <InstructorSelector
                          value={instructorField.value}
                          onChange={(value) => {
                            instructorField.onChange(value);
                            handleInstructorSelect(value, index);
                          }}
                          selectedInstructor={instructor}
                          disabled={loading[instructorField.value]}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {instructor && (
                  <>
                    <FormField
                      control={form.control}
                      name={`instructors.${index}.title`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="e.g. Senior Software Engineer at Google"
                              className="resize-none"
                              {...field}
                              value={field.value || ''}
                            />
                          </FormControl>
                          <FormDescription>
                            A brief title or role description for this
                            instructor
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name={`instructors.${index}.bio`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bio</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Write a brief bio..."
                              className="resize-none"
                              {...field}
                              value={field.value || ''}
                            />
                          </FormControl>
                          <FormDescription>
                            A short biography highlighting expertise and
                            experience
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name={`instructors.${index}.featured`}
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Featured Instructor</FormLabel>
                            <FormDescription>
                              Feature this instructor prominently on the course
                              page
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                  </>
                )}
              </div>
            );
          })
        )}
      </CardContent>
      <CardFooter>
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            append({
              instructorId: '',
              bio: '',
              title: '',
              featured: false,
            })
          }
        >
          Add Instructor
        </Button>
      </CardFooter>
    </Card>
  );
}
