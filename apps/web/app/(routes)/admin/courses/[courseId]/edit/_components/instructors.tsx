'use client';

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
import { Switch } from '@learnify/design-system/components/ui/switch';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { PlusCircle, X } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';
import type { EditCourseFormValues } from '../schema';

interface InstructorsProps {
  form: UseFormReturn<EditCourseFormValues>;
}

export function Instructors({ form }: InstructorsProps) {
  const instructors = form.watch('instructors') || [];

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
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name={`instructors.${index}.instructorId`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Instructor ID</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          value={field.value || ''}
                          placeholder="Enter instructor ID"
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
              </div>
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
              title: '',
              bio: '',
              featured: false,
            },
          ]);
        }}
      >
        <PlusCircle className="mr-2 h-4 w-4" />
        Add Instructor
      </Button>
    </div>
  );
}
