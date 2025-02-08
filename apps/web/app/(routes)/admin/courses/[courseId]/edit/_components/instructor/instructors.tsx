'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import {
  FormControl,
  FormDescription,
  FormItem,
  FormLabel,
} from '@learnify/design-system/components/ui/form';
import { Trash2 } from 'lucide-react';
import { InstructorSelector } from './components/instructor-selector';
import { useInstructorForm } from './hooks/use-instructor-form';

interface InstructorsProps {
  courseId: string;
  initialInstructors?: {
    instructorId: string;
    bio?: string | null;
    headline?: string | null;
    image?: string | null;
  }[];
}

export function Instructors({
  courseId,
  initialInstructors,
}: InstructorsProps) {
  const {
    instructors,
    profiles,
    loading,
    searchError,
    handleInstructorSelect,
    handleRemoveInstructor,
  } = useInstructorForm(courseId, initialInstructors);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Course Instructors</CardTitle>
        <CardDescription>
          Add and manage instructors for this course
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {instructors.length === 0 ? (
          <div className="py-6 text-center text-muted-foreground text-sm">
            No instructors added yet. Use the search below to add an instructor.
          </div>
        ) : (
          instructors.map((instructor) => {
            const profile = profiles[instructor.instructorId];
            const isLoading = loading[instructor.instructorId];
            return (
              <div
                key={instructor.instructorId}
                className="relative space-y-4 rounded-lg border p-4"
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                  onClick={() =>
                    handleRemoveInstructor(instructor.instructorId)
                  }
                  disabled={isLoading}
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="sr-only">Remove instructor</span>
                </Button>
                <FormItem>
                  <FormLabel>Instructor</FormLabel>
                  <FormControl>
                    <InstructorSelector
                      value={instructor.instructorId}
                      selectedInstructor={profile}
                      disabled
                    />
                  </FormControl>
                </FormItem>
              </div>
            );
          })
        )}
      </CardContent>
      <CardFooter>
        <div className="w-full">
          <FormItem>
            <FormLabel>Add Instructor</FormLabel>
            <FormControl>
              <InstructorSelector
                value=""
                onChange={handleInstructorSelect}
                disabled={loading.save}
                error={searchError || undefined}
              />
            </FormControl>
            <FormDescription>
              Search for instructors by name or email
            </FormDescription>
          </FormItem>
        </div>
      </CardFooter>
    </Card>
  );
}
