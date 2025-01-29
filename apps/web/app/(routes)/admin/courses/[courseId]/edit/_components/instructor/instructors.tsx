'use client';

import { getInstructorProfile } from '@/app/(server)/actions/users';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { Input } from '@learnify/design-system/components/ui/input';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { Switch } from '@learnify/design-system/components/ui/switch';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { PlusCircle, X } from 'lucide-react';
import { useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { EditCourseFormValues } from '../../schema';
import { InstructorProfileModal } from './components/instructor-profile-modal';
import { InstructorSelector } from './components/instructor-selector';
import type { InstructorFormData } from './types';

interface InstructorsProps {
  form: UseFormReturn<EditCourseFormValues>;
}

export function Instructors({ form }: InstructorsProps) {
  const instructors = form.watch('instructors') || [];
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const handleInstructorSelect = async (
    instructorId: string,
    index: number
  ) => {
    try {
      const currentInstructors = form.getValues('instructors') || [];
      const response = await getInstructorProfile(instructorId);

      if (response.success && response.data) {
        const instructorData = response.data;
        const existingInstructor = instructorData.courseInstructor?.[0];

        currentInstructors[index] = {
          instructorId: instructorData.id,
          bio: existingInstructor?.bio || '',
          title: existingInstructor?.title || '',
          featured: existingInstructor?.featured || false,
        };
        form.setValue('instructors', currentInstructors);
      } else {
        toast.error('Failed to load instructor details');
      }
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Error selecting instructor:', error);
      toast.error('Failed to load instructor details');
    }
  };

  const handleProfileSubmit = (data: InstructorFormData) => {
    try {
      const currentInstructors = form.getValues('instructors') || [];
      if (editingIndex !== null) {
        currentInstructors[editingIndex] = {
          ...currentInstructors[editingIndex],
          bio: data.bio || '',
          title: data.title || '',
          featured: data.featured,
        };
        form.setValue('instructors', currentInstructors);
        setEditingIndex(null);
      }
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Error updating instructor profile:', error);
      toast.error('Failed to update instructor profile');
    }
  };

  return (
    <div className="space-y-4">
      {instructors.map((_instructor, index) => (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="font-semibold text-base">
              Instructor {index + 1}
            </CardTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                const newInstructors = instructors.filter(
                  (_, i) => i !== index
                );
                form.setValue('instructors', newInstructors);
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              <FormField
                control={form.control}
                name={`instructors.${index}.instructorId`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Search Instructor</FormLabel>
                    <FormControl>
                      <InstructorSelector
                        value={field.value}
                        onChange={(value) => {
                          field.onChange(value);
                          handleInstructorSelect(value, index);
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name={`instructors.${index}.title`}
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
                name={`instructors.${index}.bio`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bio</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        value={field.value || ''}
                        placeholder="Enter instructor bio"
                        className="h-20 resize-none"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name={`instructors.${index}.featured`}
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
            </div>
          </CardContent>
        </Card>
      ))}

      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={() => {
          const currentInstructors = form.getValues('instructors') || [];
          form.setValue('instructors', [
            ...currentInstructors,
            {
              instructorId: '',
              title: null,
              bio: null,
              featured: false,
            },
          ]);
        }}
      >
        <PlusCircle className="mr-2 h-4 w-4" />
        Add Instructor
      </Button>

      {editingIndex !== null && (
        <InstructorProfileModal
          open={editingIndex !== null}
          onClose={() => setEditingIndex(null)}
          onSubmit={handleProfileSubmit}
          defaultValues={{
            instructorId: instructors[editingIndex]?.instructorId,
            bio: instructors[editingIndex]?.bio || null,
            title: instructors[editingIndex]?.title || null,
            featured: instructors[editingIndex]?.featured || false,
          }}
          loading={false}
        />
      )}
    </div>
  );
}
